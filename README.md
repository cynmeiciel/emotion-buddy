# Emotion Buddy

Ứng dụng Android hỗ trợ phụ huynh chuẩn bị cho trẻ tự kỷ trước hoạt động hằng ngày và tình huống mới:
lịch trình bằng hình, AI chia nhỏ việc, AI soạn câu chuyện xã hội — **AI soạn nháp, phụ huynh duyệt**.
Bài tập lớn CO3043 — Phát triển ứng dụng trên thiết bị di động.

> Ứng dụng không chẩn đoán và không thay thế can thiệp của chuyên gia.

Stack: Expo SDK 58 (React Native 0.88, TypeScript, Expo Router) · Supabase (Postgres + RLS, Auth, Edge Functions) ·
expo-sqlite (offline) · Zustand · TanStack Query · Zod 4. Chi tiết thiết kế: `docs/report/`, `docs/spec/`.

## Cài đặt trên Arch Linux

```bash
# 1. Công cụ
sudo pacman -S --needed nodejs npm git docker jdk17-openjdk
sudo systemctl enable --now docker
sudo usermod -aG docker $USER          # đăng xuất/đăng nhập lại sau lệnh này

# Android SDK + emulator: cài Android Studio (AUR), mở SDK Manager để cài SDK + một emulator
yay -S android-studio
export ANDROID_HOME=$HOME/Android/Sdk  # thêm vào ~/.bashrc hoặc ~/.zshrc
export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator
# Kiểm tra lại phiên bản JDK mà React Native 0.88 yêu cầu trong docs.expo.dev trước khi build.

# 2. Mã nguồn
npm install

# 3. Supabase local (cần Docker)
npx supabase start                      # in ra API URL và publishable key
npx supabase db reset                   # chạy migrations + seed.sql
cp supabase/functions/.env.example supabase/functions/.env   # LLM_PROVIDER=mock mặc định
npx supabase functions serve            # chạy Edge Functions

# 4. App
cp .env.example .env.local              # điền EXPO_PUBLIC_SUPABASE_URL / _PUBLISHABLE_KEY
#   emulator Android truy cập máy host qua 10.0.2.2 → URL: http://10.0.2.2:54321
npm run android:build                   # development build (expo run:android) — cần vì có native modules
npm start                               # các lần sau
```

Tài khoản demo sau `db reset`: `demo@emotionbuddy.test` / `demo123456` (bé "Bin", lịch hôm nay, 1 việc đã duyệt,
1 bản nháp AI có cảnh báo, 1 truyện, 3 ghi chép).

Build APK để nộp: `npx eas-cli@latest build --profile preview --platform android` (cần tài khoản Expo; xem báo cáo §6.1.4).

## Kiểm tra

```bash
npm run check        # typecheck + lint + jest + kiểm tra migration trên PGlite (không cần Docker)
```

Kiểm tra Edge Functions bằng Deno: xem `CLAUDE.md`. Kiểm thử thủ công theo `docs/spec/05-ke-hoach-kiem-thu.md` (T-01…T-37).

## AI

Mặc định `LLM_PROVIDER=mock`: phản hồi JSON mẫu, không gửi dữ liệu trẻ ra ngoài (báo cáo §6.3.2). Chỉ chuyển sang
`groq` khi nhóm đã xác nhận điều khoản cho phép đối tượng của đề tài. Gemini **không** được dùng (điều khoản Gemini API
loại trừ ứng dụng hướng tới người dưới 18 tuổi).

## Cấu trúc

Xem `CLAUDE.md` (mục Layout). Tóm tắt: `src/app` (màn hình theo Expo Router), `src/lib` (Supabase, SQLite, đồng bộ,
nhắc lịch), `supabase/migrations` (17 bảng, RLS, RPC), `supabase/functions` (5 Edge Function + logic dùng chung).
