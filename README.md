# Finance Planner

Ứng dụng web quản lý thu chi cá nhân và theo dõi mục tiêu tiết kiệm. Mỗi tài khoản có dữ liệu giao dịch và Wishlist riêng.

## Chức năng

- Đăng ký, đăng nhập bằng email/mật khẩu; đăng nhập và liên kết GitHub khi đã cấu hình OAuth; đăng xuất.
- Thêm, xem, sửa, xóa giao dịch thu/chi; kiểm tra dữ liệu phía server bằng Zod.
- Lọc giao dịch theo loại, danh mục và khoảng ngày. Bộ lọc được lưu trên URL.
- Dashboard hiển thị tổng thu, tổng chi, số dư và số giao dịch trên toàn bộ thời gian.
- Biểu đồ tròn và bảng chi tiêu theo danh mục của tháng hiện tại; biểu đồ và bảng so sánh chi tiêu trong 6 tháng gần nhất. Ranh giới tháng tính theo giờ Việt Nam (UTC+7).
- Wishlist có tên mục tiêu, giá mục tiêu, mức ưu tiên và tiến độ tiết kiệm.
- Thông báo khi đạt các mốc Wishlist 50%, 75%, 100%; lưu mốc đã thông báo trong database để tránh báo lặp.

Tiền được lưu bằng số nguyên VND. Số dư bằng tổng thu trừ tổng chi. Tiến độ mỗi mục tiêu bằng `số dư / giá mục tiêu × 100%`, giới hạn từ 0% đến 100%. Mỗi mục tiêu sử dụng cùng toàn bộ số dư hiện tại để tính tiến độ; ứng dụng chưa phân bổ tiền riêng cho từng mục tiêu.

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Framework và giao diện | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4 |
| Dữ liệu | PostgreSQL, Prisma ORM 7, adapter `@prisma/adapter-pg` |
| Xác thực | Better Auth 1.7 |
| Validation | Zod 4 |
| Biểu đồ và thông báo | Recharts, Sonner |
| Kiểm thử | Vitest, React Testing Library |
| CI | GitHub Actions |

Phiên bản cụ thể và các lệnh được khai báo trong [package.json](package.json). Repository có `package-lock.json`; dùng npm để cài đặt theo lockfile.

## Chạy trên máy cá nhân

### 1. Chuẩn bị

- Git, Node.js **24** và npm. Node.js 24 là phiên bản đang dùng trong CI.
- Một database PostgreSQL có quyền tạo bảng và áp dụng migration. Có thể sử dụng database Neon riêng.
- Kết nối mạng để cài dependencies và tải font Google khi build.

```sh
git clone https://github.com/vunguyetanhmail-source/finance-planner.git
cd finance-planner
npm ci
```

### 2. Cấu hình môi trường

Tạo `.env` từ [.env.example](.env.example). Lệnh sau dùng được trong PowerShell và các shell thông dụng; chỉ chạy khi chưa có `.env` để giữ cấu hình hiện có:

```sh
node -e "require('node:fs').copyFileSync('.env.example', '.env', require('node:fs').constants.COPYFILE_EXCL)"
```

Điền các biến trong `.env`:

| Biến | Bắt buộc | Giá trị |
| --- | --- | --- |
| `DATABASE_URL` | Có | Connection string của database PostgreSQL, giữ các tham số SSL theo cấu hình của nhà cung cấp. |
| `BETTER_AUTH_URL` | Có | URL ứng dụng; khi chạy local mặc định là `http://localhost:3000`. |
| `BETTER_AUTH_SECRET` | Có | Chuỗi ngẫu nhiên riêng, dài ít nhất 32 ký tự. |
| `GITHUB_CLIENT_ID` | Khi dùng GitHub | Client ID của GitHub OAuth App. |
| `GITHUB_CLIENT_SECRET` | Khi dùng GitHub | Client secret của cùng OAuth App. |

Sinh secret rồi chép kết quả vào `BETTER_AUTH_SECRET`:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Để trống cả hai biến GitHub nếu chỉ dùng email/mật khẩu. Nếu bật GitHub, phải điền đủ cả hai. Không commit `.env` hoặc secret thật; `.env.example` chỉ chứa placeholder.

### 3. Tạo bảng và Prisma Client

Repository sử dụng file cấu hình **`prisma7.config.ts`**. Áp dụng các migration đã có vào database đã cấu hình:

```sh
npx --no-install prisma migrate deploy --config prisma7.config.ts
npm run db:generate
```

Lệnh migration thay đổi cấu trúc database được trỏ bởi `DATABASE_URL`. Khi chạy local, sử dụng database phát triển của riêng mình. Không cần reset database để chạy dự án.

### 4. Khởi động

```sh
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000), vào `/register` để tạo tài khoản. Sau khi đăng nhập, thêm giao dịch tại `/transactions` và mục tiêu tại `/wishlist`.

Nếu dùng cổng khác, ví dụ `npm run dev -- --port 3001`, cập nhật `BETTER_AUTH_URL` và callback GitHub cho cùng cổng rồi khởi động lại ứng dụng.

## GitHub OAuth — tùy chọn

Cấu hình GitHub OAuth App cho môi trường local:

| Trường | Giá trị local |
| --- | --- |
| Homepage URL | `http://localhost:3000` |
| Authorization callback URL | `http://localhost:3000/api/auth/callback/github` |

Điền `GITHUB_CLIENT_ID` và `GITHUB_CLIENT_SECRET` vào `.env`, sau đó khởi động lại server. Nút tiếp tục với GitHub sẽ xuất hiện ở trang đăng nhập/đăng ký; người đã đăng nhập có thể liên kết GitHub từ menu tài khoản.

Khi triển khai lên tên miền khác, dùng `BETTER_AUTH_URL` của môi trường đó và callback `<BETTER_AUTH_URL>/api/auth/callback/github` tương ứng.

## Dữ liệu mẫu — tùy chọn

Sau khi áp dụng migration và sinh Prisma Client:

```sh
npm run db:seed
```

Seed tạo/cập nhật user `demo@finance-planner.example` và 30 giao dịch mẫu tháng 11/2026 gắn với user này. Chạy lại sẽ cập nhật các giao dịch mẫu theo ID cố định.

**Seed không tạo mật khẩu hoặc tài khoản xác thực Better Auth.** Email demo trên không phải tài khoản đăng nhập được cung cấp sẵn. Tài khoản tự đăng ký có dữ liệu riêng, ban đầu trống và không tự nhận giao dịch mẫu. Vì dữ liệu seed thuộc tháng 11/2026, biểu đồ tháng hiện tại có thể không hiển thị chúng.

## Các trang và API

| Đường dẫn | Chức năng |
| --- | --- |
| `/` | Trang giới thiệu |
| `/register`, `/login` | Đăng ký và đăng nhập |
| `/dashboard` | Tổng quan và biểu đồ tài chính |
| `/transactions` | Danh sách, bộ lọc và form thêm giao dịch |
| `/transactions/[id]/edit` | Sửa giao dịch thuộc tài khoản hiện tại |
| `/wishlist` | Danh sách, tiến độ và form thêm mục tiêu |
| `/wishlist/[id]/edit` | Sửa mục tiêu thuộc tài khoản hiện tại |
| `/api/transactions` | API GET giao dịch của người đang đăng nhập; trả HTTP 401 khi chưa đăng nhập |
| `/api/auth/[...all]` | Endpoint xác thực do Better Auth xử lý |
| `/db-check` | Kiểm tra kết nối database, yêu cầu đăng nhập và chỉ có khi chạy development |

Các trang dữ liệu riêng yêu cầu đăng nhập. Server lấy `userId` từ session và kiểm tra quyền sở hữu khi đọc, sửa hoặc xóa dữ liệu.

## Cấu trúc source

| Vị trí | Vai trò |
| --- | --- |
| [app/](app/) | Các trang App Router, Route Handlers, Server Actions và component gắn với từng chức năng |
| [components/ui/](components/ui/) | Thành phần giao diện dùng lại |
| [lib/](lib/) | Kết nối database, xác thực, truy vấn, validation và logic tính toán |
| [prisma/schema.prisma](prisma/schema.prisma) | Mô hình dữ liệu |
| [prisma/migrations/](prisma/migrations/) | Lịch sử thay đổi cấu trúc database |
| [prisma/seed.ts](prisma/seed.ts) | Dữ liệu mẫu |
| [prisma7.config.ts](prisma7.config.ts) | Cấu hình Prisma CLI và lệnh seed |
| [public/](public/) | Tài nguyên tĩnh |
| [.github/workflows/ci.yml](.github/workflows/ci.yml) | Quy trình kiểm tra tự động |

Test nằm cạnh source, có đuôi `.test.ts` hoặc `.test.tsx`. Thư mục `generated/prisma/` được tạo bởi `npm run db:generate`, không được lưu trong Git.

## Kiểm tra chất lượng

Sau khi cài dependencies và cấu hình môi trường, chạy:

```sh
npm run db:generate
npm run lint
npm run typecheck
npx --no-install vitest run
npm run build
```

`typecheck` sinh các kiểu của Next.js bằng `next typegen` trước khi chạy TypeScript, nên dùng được trên bản clone mới. Lệnh build tự sinh lại Prisma Client.

[GitHub Actions](https://github.com/vunguyetanhmail-source/finance-planner/actions) chạy lint, typecheck, unit/component tests và production build khi push, mở/cập nhật pull request hoặc kích hoạt thủ công. CI dùng biến môi trường giả cho quá trình khởi tạo module; không kết nối database thật, chạy migration hay seed. CI đạt không thay thế kiểm tra đăng nhập, OAuth và CRUD trên database thật.

## Chạy production

Thiết lập các biến môi trường tương tự `.env.example`, dùng URL và secret riêng của môi trường production. Áp dụng migration vào database đích trước khi sử dụng ứng dụng:

```sh
npx --no-install prisma migrate deploy --config prisma7.config.ts
npm run build
npm run start
```

Nếu triển khai trên Vercel, cấu hình các biến môi trường trong dự án Vercel và dùng `npm run build` làm lệnh build. Chạy migration như một bước triển khai riêng; build không tự áp dụng migration hoặc seed. Nếu bật GitHub OAuth, cấu hình callback đúng với tên miền triển khai.
