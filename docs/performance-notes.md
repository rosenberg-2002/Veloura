# Ghi chú: lỗi vượt CPU trên Cloudflare Workers (2026-11-28)

## Tình trạng đo được (24h, gói Workers Free)

- ~42k invocations/ngày, ~44.6% lỗi, 100% là "Exceeded CPU Time Limits".
- Median CPU 10.28 ms (giới hạn Free là 10 ms), P90 37 ms.
- Cache hit rate 0.21%.
- Traffic gần như toàn bộ là bot AI của Meta (`meta-externalagent`, ASN 32934).
- Chỉ chạy trên `veloura-movies.rosenberg-cinema.workers.dev`, chưa có custom domain.
- Logs đã bật trên dashboard. Khi deploy bằng wrangler, cần thêm vào `wrangler.jsonc`
  để không bị tắt lại:

```jsonc
"observability": {
  "logs": { "enabled": true, "head_sampling_rate": 1, "invocation_logs": true, "persist": true }
}
```

## Nguyên nhân trong code

1. Không chặn bot: không có `robots.txt`, `worker/index.ts` render mọi request.
2. Mọi trang đều `export const dynamic = "force-dynamic"`, không cache gì.
3. `app/movie/[id]/page.tsx` gọi `append_to_response` 12 phần, JSON rất lớn.
4. `components/movie/MovieEncyclopedia.tsx` tạo `new Intl.*` ở mỗi lần gọi
   `formatDate` / `formatMoney` / `regionName`.
5. `generateMetadata` và `MoviePage` đều gọi `getMovie()` (chưa kiểm chứng vinext có gộp không).
   `tmdbFetch` thử lại qua chính Worker (`WORKER_PROXY_BASE`) khi TMDB lỗi.

## Sửa nhanh

1. Chặn bot AI đầu `worker/index.ts`:

```ts
const AI_BOT_UA = /meta-externalagent|GPTBot|ClaudeBot|CCBot|Bytespider|PerplexityBot|Amazonbot/i;

const cf = (request as Request & { cf?: { verifiedBotCategory?: string } }).cf;
if (cf?.verifiedBotCategory === "AI Crawler" || AI_BOT_UA.test(request.headers.get("user-agent") ?? "")) {
  return new Response("AI crawlers are not allowed.", { status: 403 });
}
```

   Thêm `public/robots.txt` disallow `meta-externalagent`, `GPTBot`, `CCBot`.

2. Tạo Intl formatter một lần ở cấp module trong `MovieEncyclopedia.tsx`.
3. Bọc `getMovie` bằng `cache()` của React.

## Sửa lâu dài (cần quyết định)

- Gắn custom domain: có Cache API cho HTML, Bot Fight Mode, WAF, rate limiting.
  (Cần kiểm tra lại: Cache API được cho là không có tác dụng trên `*.workers.dev`.)
- Cắt bớt `append_to_response` (translations, reviews, images) hoặc tách sang trang con.
- Bỏ fallback proxy về chính Worker trong `lib/tmdb.ts`.

## Trạng thái (2026-11-29)

Đã làm trong code (chưa deploy, nên production vẫn chạy bản cũ):

- [x] Chặn bot AI trong `worker/index.ts` (trả 403 trước khi render) + `public/robots.txt`.
- [x] Intl formatter tạo một lần mỗi isolate (nay nằm trong `lib/i18n.ts`, một bộ cho mỗi ngôn ngữ).
- [x] `getMovie` bọc `cache()`.
- [x] Bỏ fallback proxy về chính Worker và xóa route `/api/tmdb`.
- [x] `observability.logs` trong `wrangler.jsonc`.
- [x] Thêm: bỏ request `/genre/movie/list` (tên thể loại có sẵn trong `lib/messages.ts`).
- [x] Thêm: bỏ toàn bộ logo; trang người và hãng phim dùng bảng chữ thay lưới poster (ít ảnh hơn).
- [x] Thêm: xóa ~20 KB CSS chết.

Chưa làm (cần quyết định):

- [ ] Custom domain + Cache API / Bot Fight Mode / WAF.
- [ ] Cắt bớt `append_to_response` (đổi nội dung trang phim, bạn đã chọn không đổi).

Chi phí mới cần biết:

- Trang chủ thêm 2 request TMDB (phim sắp chiếu, trailer của phim nổi bật).
- Tiếng Việt: chuẩn hóa NFC toàn bộ JSON TMDB (sửa lỗi dấu tách rời), tốn thêm một chút CPU mỗi request.
- Mỗi request đọc cookie ngôn ngữ (rất rẻ).
- Giải thưởng lấy từ Wikidata SPARQL (`lib/wikidata.ts`):
  - Trang phim/TV: 1 truy vấn, stream sau qua `<Suspense>` nên không chặn phần TMDB. Wikidata mất 2-5 giây (thời gian chờ mạng, không tính CPU).
  - `/awards/[id]`: truy vấn lớn nhất (Best Picture ~1.755 dòng) dùng TSV thay JSON: 260 KB thay vì 950 KB, parse nhanh hơn ~5 lần. Nhãn chỉ lấy cho thập kỷ đang xem (lấy nhãn toàn bộ mất ~16 giây).
  - Wikidata giới hạn tần suất theo IP; nếu bị chặn, trang hiện thông báo lỗi thay vì vỡ.

## Kiểm tra sau khi deploy

- Metrics: Median CPU < 10 ms, Errors giảm.
- Observability: lọc `verifiedBotCategory = AI Crawler`, phải thấy status 403.

## Vercel (nhánh `vercel`)

- Chạy bằng Next.js thật (`next build`), không còn vinext/Wrangler.
- Chặn bot AI chuyển sang `proxy.ts` (quy ước Next 16, trước đây là middleware).
- `fetch(..., { next: { revalidate } })` trong `lib/tmdb.ts` giờ thật sự dùng Data Cache của Vercel, cộng thêm bộ nhớ đệm `lib/memo.ts`.
- Biến môi trường đặt trong Vercel → Settings → Environment Variables (cùng tên như `.dev.vars`).

## Vercel tối ưu (đo lab, Lighthouse 13, 13 trang)

- Function đặt ở `hkg1` (`vercel.json`), gần người dùng Việt Nam hơn `iad1`.
- Font tự host bằng `next/font`, không còn CSS chặn hiển thị từ Google Fonts; chỉ tải sẵn latin, không khai báo kiểu nghiêng (không dùng, mà next/font sẽ tải sẵn).
- Skeleton tải trang cao ít nhất 100vh: CLS desktop từ ~0,2 về 0.
- Hero: `sizes` coi khung là 1280px tới 1599px, máy 1x không tải ảnh original 1,6 MB.
- Trang phim: tối đa 20 backdrop / 32 poster / 16 logo, review cắt 600 ký tự, collection stream sau.
- Wikidata dùng Data Cache (`revalidate` 1 ngày); trang chủ, trang hãng phim chạy request song song.
- Không đặt `fetchPriority="high"` cho nhiều thẻ phim cùng lúc: đo thấy LCP mobile chậm hơn vì tranh băng thông.
- Kết quả: điểm desktop trung bình 88,8 → 99,8; mobile 88,8 → 92,2.
