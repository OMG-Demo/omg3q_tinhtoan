// Dữ liệu mặc định cho trang Tính Nạp.
// Tất cả bảng này đều sửa được ngay trên web (nút "✏️ Sửa bảng dữ liệu"),
// sửa ở đây chỉ để thay đổi giá trị mặc định / khi bấm "Đặt lại".

const NAP_DATA = {
  // Tăng số này khi đổi bảng mặc định -> bản lưu cũ trên máy sẽ được cập nhật theo
  version: 2,

  // Gói nạp: name, price (VNĐ), nb (NB nhận), item (Vật phẩm lễ nhận),
  // max (số lần tối đa mỗi gói / 1 lễ), q1/q2 (SL chọn ở Lễ 1 / Lễ 2)
  packages: [
    { name: "Gói 100K", price: 100000, nb: 400, item: 2, max: 10, q1: 0, q2: 0 },
    { name: "Gói 500K", price: 500000, nb: 2000, item: 4, max: 10, q1: 0, q2: 0 },
    { name: "Gói 1 triệu", price: 1000000, nb: 4000, item: 6, max: 10, q1: 0, q2: 0 },
    { name: "Gói 1,5 triệu", price: 1500000, nb: 6000, item: 10, max: 10, q1: 0, q2: 0 },
    { name: "Gói 3 triệu", price: 3000000, nb: 12000, item: 20, max: 10, q1: 0, q2: 0 },
    { name: "Gói 5 triệu", price: 5000000, nb: 20000, item: 35, max: 10, q1: 0, q2: 0 },
  ],

  // Đổi quà Lễ bằng Vật phẩm lễ (6 ngày, cộng dồn vật phẩm của cả 2 lễ)
  // cost = giá gốc, sale = giá đã giảm ("" = không giảm)
  // pick = có đổi không; cnt = SL nhận khi Lễ đôi (1–2, mặc định 1). Lễ đơn luôn = 1
  le: [
    { name: "Túi Chọn Thời Trang Huyền Kim", amount: 1, cost: 180, sale: "", pick: true, cnt: 1 },
    { name: "Túi Chọn Trân Phẩm Tướng", amount: 1, cost: 100, sale: "", pick: true, cnt: 1 },
  ],

  // Tiệm thần bí (6 ngày): 1 NB = 1 điểm, cộng dồn NB của cả 2 lễ
  // req = NB tích lũy cần đạt để mở, cost = điểm mỗi lần đổi, max = số lần đổi tối đa
  shop: [
    { name: "Túi Chọn Trân Phẩm Tướng", amount: 1, req: 100000, cost: 50000, max: 10, qty: 0, note: "" },
    { name: "Túi Chọn Hồn Kỹ Thái Kim", amount: 1, req: 30000, cost: 22500, max: 4, qty: 0, note: "" },
  ],

  // Hoàn trả nạp (3 ngày đầu — chỉ tính NB của Lễ 1, không cộng dồn Lễ 2)
  // Mỗi mốc chọn 1 trong các quà. options: [tên, số lượng]
  refund: [
    {
      req: 45000, choice: 0, options: [
        ["Túi Chọn Mảnh Binh Thư Âm Kim", 40],
        ["Túi Chọn Mảnh Thần Khí Âm Kim", 80],
        ["Túi Chọn Hồn Kỹ Âm Kim", 2],
        ["Túi Chọn Mảnh Binh Phù Vàng", 80],
        ["Quà Chọn Mảnh Thần Khí Vàng", 80],
      ],
    },
    {
      req: 60000, choice: 0, options: [
        ["Túi Chọn Mảnh Binh Thư Thái Kim", 30],
        ["Túi Chọn Mảnh Binh Thư Tử Kim", 45],
        ["Túi Chọn Mảnh Thần Khí Tử Kim", 45],
        ["Túi Chọn Mảnh Binh Thư-Kim", 65],
        ["Túi Chọn Mảnh Binh Phù Vàng", 90],
      ],
    },
    {
      req: 90000, choice: 0, options: [
        ["Túi Chọn Hồn Kỹ Thái Kim", 2],
        ["Túi Chọn Hồn Kỹ Tử Kim", 3],
        ["Túi Chọn Mảnh Binh Thư Âm Kim", 50],
        ["Túi Chọn Mảnh Thần Khí Âm Kim", 100],
        ["Túi Chọn Mảnh Binh Thư-Kim", 75],
      ],
    },
    {
      req: 120000, choice: 0, options: [
        ["Túi Chọn Mảnh Binh Thư Thái Kim", 40],
        ["Túi Chọn Hồn Kỹ Thái Kim", 2],
        ["Túi Chọn Hồn Kỹ Tử Kim", 4],
        ["Túi Chọn Mảnh Binh Thư Tử Kim", 60],
        ["Túi Chọn Mảnh Thần Khí Tử Kim", 60],
      ],
    },
  ],
};
