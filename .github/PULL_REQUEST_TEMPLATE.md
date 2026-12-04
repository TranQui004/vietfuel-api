## Tóm tắt / Summary

- Thay đổi gì? / What changed?
- Vì sao cần thay đổi này? / Why is this change needed?
- Issue liên quan / Related issue: `#...`

## Loại thay đổi / Type of Change

- [ ] `feat` — Tính năng mới / New feature
- [ ] `fix` — Sửa lỗi / Bug fix
- [ ] `scraper` — Cập nhật nguồn dữ liệu / Scraper fix
- [ ] `i18n` — Dịch thuật / Thêm ngôn ngữ mới / Translation
- [ ] `docs` — Tài liệu / Documentation
- [ ] `refactor` — Tái cấu trúc / Refactoring
- [ ] `test` — Kiểm thử / Tests

## Danh sách kiểm tra / Checklist

- [ ] `npm run typecheck` không lỗi / passes with 0 errors
- [ ] `npm test` vượt qua toàn bộ / all unit & integration tests pass
- [ ] `npm run deploy:dry-run` đóng gói thành công / Worker bundle succeeds
- [ ] Đã chạy `npm run test:live` (nếu có sửa scraper) / ran live tests if scrapers changed
- [ ] Đã cập nhật tài liệu song ngữ liên quan (nếu cần) / updated bilingual docs if needed
- [ ] Không commit file tạm, bí mật, `.env`, `wrangler.local.toml`, `data/` hoặc `.agents/`

## Ghi chú / Notes

Ảnh chụp màn hình, mẫu JSON phản hồi hoặc ngữ cảnh bổ sung (nếu có).
