# Tài Xỉu – Vui Xuân · Phiên bản 1.1

Game giải trí ngày Tết cho 2 người: **1 nhà cái** và **1 con bạc**.
- **Màn hình chính** chạy trên máy tính: hiện mã QR, bàn chơi, xúc xắc và kết quả.
- **Người chơi** dùng điện thoại quét mã QR để vào bàn. Không cần cài app hay đăng ký tài khoản.

Tài liệu này hướng dẫn cài game lên mạng và **mở màn hình chính trên máy tính**.

---

## 1. Bộ mã nguồn

```
tai-xiu-tet-v1.1/
├── index.html        Trang chính (dùng chung cho máy tính và điện thoại)
├── css/
│   └── style.css     Giao diện: màu sắc, bố cục, hiệu ứng
├── js/
│   └── game.js       Logic: luật chơi, kết nối, màn hình, âm thanh, tạm dừng
├── assets/
│   ├── tai.png       Chữ 大 (Tài)
│   └── xiu.png       Chữ 小 (Xỉu)
└── README.md         Tài liệu này
```

Cùng một trang `index.html` sẽ hiện giao diện khác nhau tùy cách mở:

| Cách mở | Hiện ra |
|---|---|
| `…/index.html` hoặc `…/` (không có gì phía sau) | **Màn hình chính** trên máy tính |
| `…/?room=<mã bàn>` (tự có khi quét QR) | **Màn hình điện thoại** của người chơi |

Trình duyệt tự tải các thư viện sau từ internet, bạn không cần cài gì:
- **PeerJS 1.5.4**: kết nối máy tính với điện thoại.
- **qrcode-generator 1.4.4**: tạo mã QR.
- **Google Fonts** (Lobster, Be Vietnam Pro): phông chữ.

---

## 2. Cần chuẩn bị

| Thiết bị | Yêu cầu |
|---|---|
| Máy tính (màn hình chính) | Chrome, Edge, Firefox hoặc Safari bản mới. Nên nối với TV hoặc máy chiếu để mọi người cùng xem. |
| 2 điện thoại | Có camera quét QR và trình duyệt. |
| Mạng | Mọi máy **có internet**. **Nên dùng chung một mạng wifi** để kết nối ổn định nhất. |

> Bản 1.1 kết nối trực tiếp giữa máy tính và điện thoại. Nếu các máy ở mạng khác nhau, ví dụ một máy dùng 4G, thì một số nhà mạng có thể chặn kết nối. Vì vậy hãy cho cả 3 máy dùng chung wifi.

---

## 3. Cài game lên GitHub Pages (làm một lần)

GitHub Pages miễn phí và cho bạn một link **https** cố định. Điện thoại cần link này để quét QR vào bàn.

1. Đăng nhập [github.com](https://github.com). Chưa có tài khoản thì bấm **Sign up** để đăng ký miễn phí.
2. Bấm dấu **+** ở góc trên bên phải, chọn **New repository**.
   - **Repository name**: ví dụ `tai-xiu-tet`
   - Chọn **Public**
   - Bấm **Create repository**
3. Ở trang repository vừa tạo, bấm **uploading an existing file**, hoặc **Add file → Upload files**.
4. Giải nén file zip, mở thư mục `tai-xiu-tet-v1.1`, rồi chọn và kéo thả **tất cả bên trong** thư mục này vào trang GitHub: `index.html`, `README.md`, cùng các thư mục `css`, `js`, `assets`.
   > ⚠️ `index.html` phải nằm ngay ở ngoài cùng của repository. Đừng kéo cả thư mục `tai-xiu-tet-v1.1`, vì như vậy `index.html` sẽ bị nằm trong một thư mục con.
5. Kéo xuống dưới, bấm **Commit changes**.
6. Vào **Settings** (thanh trên cùng của repository), chọn **Pages** ở menu bên trái. Ở mục **Build and deployment**, chọn:
   - **Source**: Deploy from a branch
   - **Branch**: `main`, thư mục `/ (root)`

   Rồi bấm **Save**.
7. Chờ 1–2 phút rồi tải lại trang **Settings → Pages**. Phía trên sẽ hiện dòng *"Your site is live at"* kèm link dạng:
   ```
   https://<tên-tài-khoản>.github.io/tai-xiu-tet/
   ```
   **Lưu link này lại.** Đây là link mở màn hình chính.

### Đã cài bản cũ (1.0) rồi?
Vào repository, bấm **Add file → Upload files**, kéo thả toàn bộ file của bản 1.1 vào để ghi đè, rồi bấm **Commit changes**. Chờ 1–2 phút rồi làm tiếp mục 4.

---

## 4. Mở màn hình chính trên máy tính

1. Trên máy tính, mở trình duyệt và vào link ở bước 3.7, ví dụ `https://<tên-tài-khoản>.github.io/tai-xiu-tet/`.
2. Nhấn **F11** để bật toàn màn hình. Trên macOS, nhấn **Ctrl + Cmd + F**.
3. Màn hình sẽ hiện tiêu đề **Tài Xỉu – Vui Xuân · Đón Tết**, cành mai và cành đào, **mã QR** ở bên trái, hai ô **Nhà cái** và **Con bạc** đang chờ ở bên phải. Góc dưới bên trái có dòng chữ nhỏ **v1.1**.
4. **Bấm chuột một lần** vào màn hình để bật âm thanh. Nút ở cuối màn hình sẽ đổi thành **"Âm thanh: bật"**.
5. Hai người chơi mở camera điện thoại, quét mã QR, rồi chọn vai **Nhà cái** hoặc **Con bạc**.
6. Đủ 2 người thì ô trạng thái báo **"Đủ người · sắp bắt đầu!"** và ván đầu tiên tự bắt đầu sau vài giây.

> Nếu màn hình vẫn là bản cũ (không thấy chữ v1.1 hoặc không có nút Tạm dừng), nhấn **Ctrl + F5** (macOS: **Cmd + Shift + R**) để trình duyệt tải bản mới.

### Các nút trên màn hình chính

| Nút | Khi nào hiện | Tác dụng |
|---|---|---|
| **Âm thanh** | Luôn có | Bật hoặc tắt tiếng lắc xúc xắc, đếm giờ, chuông thắng, còi thua. |
| **Tạm dừng** | Trong lúc chơi | Dừng ván ở bất kỳ bước nào. Đồng hồ đứng yên. |
| **Tiếp tục** | Khi đang tạm dừng | Chơi tiếp từ đúng số giây còn lại. |
| **Dừng hẳn** | Khi đang tạm dừng | Bấm 2 lần: kết thúc ván, cả hai về vốn 100.000 đ và chọn lại vai trò. |
| **Bàn mới** | Lúc chờ người hoặc khi hết vốn | Tạo bàn mới với mã QR mới. Dùng khi có người bỏ đi và bàn bị kẹt. |

---

## 5. Cách chơi (tóm tắt cho người chơi)

1. **Con bạc** có 15 giây: chọn **Tài** hoặc **Xỉu**, chỉnh tiền bằng nút **−/+**, rồi bấm **Đặt cược**.
2. **Nhà cái** có 15 giây: chọn **Tài** hoặc **Xỉu**, rồi bấm **PLAY** để tung xúc xắc.
3. Cả ba màn hình cùng hiện kết quả. Người thắng thấy **hoa mai rơi**, người thua gặp **chú công an thổi còi**. Ván mới tự bắt đầu sau 3 giây.

Nếu hết giờ mà chưa bấm:
- Người chơi đã chọn Tài/Xỉu nhưng chưa xác nhận: máy dùng đúng lựa chọn đó.
- Chưa chọn gì: máy chọn ngẫu nhiên, còn tiền cược giữ như ván trước.

**Tạm dừng:** trên điện thoại, bấm nút ⏸ cạnh tên vai trò. Ai cũng bấm **Tiếp tục** được, kể cả trên máy tính.

**Luật:**
- Tổng 3 xúc xắc **4–10 là Xỉu**, **11–17 là Tài**.
- **Bộ ba** (ba con giống nhau): nhà cái ăn.
- Hai bên **chọn giống nhau**: không ai trả ai.
- **Chọn khác nhau**: bên sai trả cho bên đúng đúng bằng số tiền cược.
- Tiền cược từ **10.000** đến **1.000.000**, mỗi bước 10.000, và không được vượt quá số dư.
- Khi có người hết tiền thì bàn dừng. Bấm **Chơi lại** trên điện thoại để chơi tiếp.

---

## 6. Mở màn hình chính không qua GitHub (chạy trên máy tính trong mạng wifi nhà)

Dùng khi bạn muốn thử nhanh mà chưa đưa lên GitHub. Điện thoại phải **dùng chung wifi** với máy tính.

1. Cài [Python](https://www.python.org/downloads/). Trên Windows, nhớ tick ô **Add Python to PATH** khi cài.
2. Mở thư mục `tai-xiu-tet-v1.1`, rồi mở cửa sổ lệnh tại đó:
   - **Windows**: bấm vào thanh địa chỉ của thư mục, gõ `cmd`, nhấn Enter.
   - **macOS**: chuột phải vào thư mục, chọn **New Terminal at Folder**.
3. Gõ lệnh sau rồi nhấn Enter, và **để nguyên cửa sổ này mở** trong suốt lúc chơi:
   ```
   python -m http.server 8000
   ```
   Trên macOS, nếu lệnh không chạy thì dùng `python3 -m http.server 8000`.
4. Tìm địa chỉ IP của máy tính:
   - **Windows**: mở thêm một cửa sổ `cmd`, gõ `ipconfig`, xem dòng **IPv4 Address**, ví dụ `192.168.1.25`.
   - **macOS**: vào **System Settings → Wi-Fi → Details**, xem mục **IP Address**.
5. Trên máy tính, mở trình duyệt và vào `http://192.168.1.25:8000`, thay bằng IP thật của máy bạn.
   > ⚠️ **Không mở bằng `localhost`** và **không nhấp đúp file `index.html`**. Mã QR được tạo từ địa chỉ đang mở, nên mở theo hai cách đó thì điện thoại sẽ không vào được.
6. Làm tiếp từ bước 2 của mục 4.

Nếu Windows hỏi có cho Python truy cập mạng không, chọn **Allow** để điện thoại vào được.

---

## 7. Gặp sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| Màn hình chính báo "Không tải được thư viện" | Máy tính chưa có internet. Kiểm tra mạng rồi tải lại trang. |
| Màn hình chính đứng ở "Đang mở bàn chơi…" lâu | Tải lại trang. Nếu vẫn vậy, kiểm tra internet hoặc thử trình duyệt khác. |
| Trang trắng hoặc hiện danh sách file | `index.html` chưa nằm ở ngoài cùng repository. Xem lại bước 3.4. |
| Link GitHub báo lỗi 404 | Chờ thêm 1–2 phút sau khi bấm Save ở Settings → Pages, rồi tải lại. |
| Không thấy nút Tạm dừng hay chữ v1.1 | Trình duyệt đang giữ bản cũ. Nhấn **Ctrl + F5**. |
| Điện thoại báo "Chưa thấy bàn chơi" | Màn hình chính phải đang mở. Cho các máy dùng chung wifi rồi quét lại QR. |
| Điện thoại báo "Bàn đã đủ người" | Đã đủ 2 người. Nếu bàn bị kẹt, bấm **Bàn mới** trên máy tính rồi quét lại. |
| Không có tiếng | Bấm chuột vào màn hình máy tính một lần và kiểm tra nút **Âm thanh**. Kiểm tra cả loa và âm lượng của máy. |
| Quét QR xong không kết nối được dù cùng wifi | Một số wifi công cộng chặn kết nối giữa các máy. Dùng wifi nhà, hoặc phát wifi từ một điện thoại rồi cho cả 3 máy cùng vào. |

---

## 8. Tùy chỉnh

Các con số của game nằm ở dòng `const CFG = {...}` gần đầu file `js/game.js`:

| Tên | Ý nghĩa | Mặc định |
|---|---|---|
| `MIN` / `MAX` | Mức cược nhỏ nhất / lớn nhất | 10.000 / 1.000.000 |
| `STEP` | Bước tăng giảm của nút −/+ | 10.000 |
| `START` | Vốn ban đầu | 100.000 |
| `TURN` | Thời gian mỗi lượt, tính bằng mili giây | 15000 = 15 giây |
| `SHOW` | Thời gian xem kết quả | 3000 = 3 giây |

Màu sắc nằm trong phần `:root { ... }` ở đầu file `css/style.css`.

---

## 9. Quyền riêng tư và bản quyền

- Game không thu thập tên, email hay thông tin cá nhân. Điện thoại chỉ lưu một mã ngẫu nhiên để vào lại bàn khi rớt mạng.
- Âm thanh được tạo bằng code (Web Audio). Hoa mai, hoa đào, xúc xắc và chú công an được vẽ bằng code.
- Hai hình chữ 大/小 do chủ game cung cấp.
- Phông chữ Lobster và Be Vietnam Pro dùng giấy phép mở SIL Open Font License.

---

## Lịch sử phiên bản

- **1.1**: Thêm **Tạm dừng / Tiếp tục / Dừng hẳn** trên điện thoại và màn hình chính. Sửa lỗi màn "Chưa thấy bàn chơi" không hiện trên điện thoại.
- **1.0**: Bản đầu tiên.
