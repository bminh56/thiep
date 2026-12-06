# Thiệp Xinh — bản xuất bản công khai, không lộ GitHub Token

## Kiến trúc

- `index.html`, `style.css`, `app.js`: website tĩnh chạy trên GitHub Pages.
- `worker.js`: Cloudflare Worker nhận dữ liệu thiệp và ghi file HTML vào GitHub Repository.
- GitHub PAT chỉ nằm trong Cloudflare Worker Secret `GITHUB_TOKEN`, không gửi xuống trình duyệt.
- Mỗi thiệp được lưu trong `cards/<tieude>.html`.

## A. Đưa website lên GitHub Pages

1. Tạo Repository, ví dụ `tao-thiep-online`.
2. Upload `index.html`, `style.css`, `app.js` vào thư mục gốc.
3. Vào Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
4. Chờ Pages được triển khai. Ghi lại chính xác origin của website:
   - Project Pages: `https://USERNAME.github.io`
   - Custom domain: `https://tenmiencuaban`
   (Worker tự thêm tên repository vào URL khi cần.)

## B. Tạo GitHub token riêng cho Worker

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens.
2. Generate new token.
3. Repository access: Only select repositories → chọn đúng repository.
4. Repository permissions → Contents: Read and write.
5. Tạo token. Không dán token vào file frontend, commit hoặc chia sẻ công khai.

## C. Triển khai Cloudflare Worker

1. Đăng nhập Cloudflare Dashboard → Workers & Pages → Create → Worker.
2. Tạo Worker mới và dán nội dung `worker.js`, sau đó Deploy.
3. Vào Worker → Settings → Variables and Secrets.
4. Thêm các biến:
   - `GITHUB_OWNER` = GitHub username hoặc organization.
   - `GITHUB_REPO` = tên repository.
   - `GITHUB_BRANCH` = `main` (hoặc branch bạn dùng).
   - `SITE_ORIGIN` = origin Pages, ví dụ `https://USERNAME.github.io` (không thêm tên repo ở cuối).
   - `ALLOWED_ORIGIN` = origin chính xác của website đang mở. Với Project Pages cũng là `https://USERNAME.github.io`.
5. Thêm `GITHUB_TOKEN` dưới dạng **Secret**, không phải plain text Variable.
6. Save và redeploy nếu Cloudflare yêu cầu.
7. Ghi lại URL Worker, ví dụ `https://thiep-publisher.<ten-tai-khoan>.workers.dev`.

## D. Dùng website

1. Mở website GitHub Pages.
2. Nhập URL Worker vào ô “Địa chỉ dịch vụ xuất bản” (có thể triển khai bản tùy chỉnh để điền sẵn URL này).
3. Điền thiệp, chọn theme và bấm Xuất bản.
4. Worker tạo/cập nhật file `cards/<tieude>.html` trên GitHub.
5. Website hiển thị link và mã QR.

## E. Lưu ý bảo mật và vận hành

- Không có GitHub Token trong trình duyệt; khách truy cập không cần tài khoản GitHub.
- Worker kiểm tra Origin và giới hạn độ dài dữ liệu. Đây là lớp bảo vệ cơ bản, không phải chống spam hoàn chỉnh.
- Vì endpoint xuất bản công khai, người khác có thể gọi API ngoài giao diện. Trước khi mở rộng công khai, nên bổ sung Cloudflare Turnstile, rate limiting và quota.
- Tiêu đề trùng tên sẽ cập nhật/ghi đè file cùng tên. Nếu muốn mỗi thiệp luôn có URL riêng, cần thêm mã ngẫu nhiên vào tên file.
- GitHub Pages cần thời gian deploy sau commit; lần đầu có thể link chưa mở được ngay.
- QR được tạo trong trình duyệt bằng QRCode.js CDN.
- Không lưu token trong localStorage, HTML hay JavaScript phía client.
