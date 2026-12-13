#!/usr/bin/env node
/**
 * policies.mjs — dữ liệu 8 trang chính sách của Điệp Xuân.
 *
 * Nguồn nội dung: chính sách đã công bố trên everon.site và dreamlandvn.com
 * (cùng do Công ty TNHH Điệp Xuân vận hành). Đã hợp nhất, bỏ phần đặc thù
 * từng nhãn hàng, giữ điều khoản áp dụng chung.
 *
 * Xem docs/CONTENT.md để biết quy tắc nội dung.
 */

export const POLICIES = [
  {
    slug: "chinh-sach-bao-hanh",
    title: "Chính sách bảo hành",
    desc: "Điều kiện bảo hành, trường hợp không được bảo hành và nơi tiếp nhận bảo hành tại Điệp Xuân.",
    intro:
      "Bảo hành áp dụng cho các sản phẩm có ghi rõ thời hạn bảo hành trong thông tin sản phẩm. Thời hạn cụ thể theo công bố của nhà sản xuất cho từng dòng sản phẩm.",
    sections: [
      {
        h: "1. Phạm vi bảo hành",
        body: [
          "Sản phẩm còn trong thời hạn bảo hành theo công bố của nhà sản xuất.",
          "Lỗi được xác định do nhà sản xuất: lỗi kỹ thuật, lỗi vật liệu, sai tiêu chuẩn công bố.",
          "Có thông tin mua hàng tại Điệp Xuân (hoá đơn, phiếu giao hàng, hoặc lịch sử đặt qua Zalo).",
        ],
      },
      {
        h: "2. Trường hợp không được bảo hành",
        body: [
          "Sản phẩm hư hỏng do sử dụng sai hướng dẫn, quá tải, hoặc dùng sai mục đích.",
          "Hư hỏng do tác động bên ngoài: cháy, ngấm nước, côn trùng, hoá chất.",
          "Sản phẩm đã bị sửa chữa, thay đổi kết cấu bởi bên không được uỷ quyền.",
          "Hao mòn tự nhiên theo thời gian sử dụng.",
          "Sản phẩm đã quá thời hạn bảo hành.",
        ],
      },
      {
        h: "3. Quy trình bảo hành",
        body: [
          "Liên hệ Zalo hoặc số điện thoại showroom để thông báo tình trạng sản phẩm.",
          "Nhân viên kiểm tra thông tin mua hàng và xác định trường hợp bảo hành.",
          "Mang sản phẩm tới showroom, hoặc gửi theo hướng dẫn của nhân viên.",
          "Thời gian xử lý dự kiến 7–15 ngày làm việc tuỳ dòng sản phẩm và tình trạng hàng.",
        ],
      },
      {
        h: "4. Chi phí",
        body: [
          "Bảo hành do lỗi nhà sản xuất: Điệp Xuân chịu chi phí xử lý.",
          "Trường hợp không thuộc phạm vi bảo hành: nhân viên báo chi phí trước khi thực hiện.",
        ],
      },
    ],
  },

  {
    slug: "chinh-sach-doi-tra",
    title: "Chính sách đổi trả",
    desc: "Điều kiện, thời hạn và các bước đổi hàng tại Điệp Xuân.",
    intro:
      "Điệp Xuân chỉ áp dụng đổi hàng (không áp dụng trả hàng) trong các trường hợp dưới đây. Mọi yêu cầu đổi hàng liên hệ qua Zalo hoặc số điện thoại của showroom đã đặt hàng.",
    notice:
      "Các mức phí, thời hạn và điều kiện trong trang này đang được hoàn thiện theo thực tế bán hàng tại showroom. Nhân viên sẽ xác nhận lại cụ thể khi anh/chị nhắn Zalo. Thông tin nhân viên xác nhận là thông tin áp dụng.",
    sections: [
      {
        h: "1. Trường hợp được đổi hàng",
        body: [
          "Giao sai số lượng, kích cỡ hoặc mẫu mã so với đơn đã xác nhận.",
          "Sản phẩm hỏng do lỗi của nhà sản xuất.",
          "Sản phẩm hư hỏng do vận chuyển: biến dạng, trầy xước, vấy bẩn, nứt vỡ.",
        ],
      },
      {
        h: "2. Điều kiện đổi hàng",
        body: [
          "Sản phẩm còn nguyên tem mác, bao bì.",
          "Không dơ bẩn, không qua giặt là, không có mùi lạ, không có dấu hiệu đã qua sử dụng.",
          "Đầy đủ quà tặng kèm theo (nếu có) và hoá đơn (nếu có).",
        ],
      },
      {
        h: "3. Thời hạn",
        body: [
          "Báo đổi trong 48 giờ kể từ khi nhận hàng (thiếu hàng, thiếu quà tặng, hoặc lỗi nhà sản xuất).",
          "Lỗi do vận chuyển: báo ngay cho nhân viên vận chuyển và nhắn Zalo cho showroom khi nhận hàng.",
          "Showroom kiểm tra và đánh giá trong 48 giờ làm việc.",
          "Khách gửi hàng đổi trong 7 ngày kể từ khi nhận hàng (theo ngày gửi / dấu bưu điện).",
          "Quá thời hạn trên, showroom không nhận đổi hàng.",
        ],
      },
      {
        h: "4. Phí vận chuyển khi đổi hàng",
        body: [
          "Đổi do lỗi nhà sản xuất: Điệp Xuân chịu phí vận chuyển.",
          "Các trường hợp khác: phí vận chuyển do hai bên thoả thuận khi đăng ký đổi.",
        ],
      },
      {
        h: "5. Hết hàng khi đổi",
        body: [
          "Nếu mẫu cần đổi đã hết hàng, khách có thể đổi sang mẫu khác đồng giá.",
          "Mẫu đổi có giá cao hơn: khách bù phần chênh lệch.",
        ],
      },
      {
        h: "6. Các bước đổi hàng",
        body: [
          "Liên hệ Zalo hoặc số điện thoại showroom đã đặt hàng để đăng ký đổi.",
          "Đóng gói sản phẩm kèm quà tặng (nếu có) và hoá đơn (nếu có).",
          "Gửi hàng về showroom Điệp Xuân theo hướng dẫn của nhân viên.",
          "Sản phẩm đổi mới được giao lại theo thoả thuận với nhân viên.",
        ],
      },
    ],
  },

  {
    slug: "chinh-sach-van-chuyen",
    title: "Chính sách vận chuyển",
    desc: "Phạm vi giao hàng, thời gian, phí vận chuyển và kiểm tra hàng khi nhận tại Điệp Xuân.",
    intro:
      "Điệp Xuân giao hàng tận nơi hoặc khách nhận trực tiếp tại showroom. Đặt hàng qua Zalo — nhân viên xác nhận phí ship và thời gian giao trước khi giao.",
    sections: [
      {
        h: "1. Phạm vi giao hàng",
        body: [
          "Giao hàng tại thành phố Đồng Hới, tỉnh Quảng Bình và tỉnh Quảng Trị.",
          "Các tỉnh, thành khác: giao qua đối tác vận chuyển.",
        ],
      },
      {
        h: "2. Hình thức nhận hàng",
        body: [
          "Nhận tại showroom: 241 Trần Hưng Đạo hoặc MG15 Shophouse Vincom, Lâm Úy, Đồng Hới — không mất phí giao hàng.",
          "Giao tận nơi: nhân viên hoặc đối tác vận chuyển giao tới địa chỉ khách đã nhắn qua Zalo.",
        ],
      },
      {
        h: "3. Thời gian giao hàng",
        table: {
          head: ["Khu vực", "Thời gian dự kiến"],
          rows: [
            ["Đồng Hới (nội thành)", "Trong ngày hoặc 1–2 ngày làm việc"],
            ["Quảng Bình, Quảng Trị (ngoài Đồng Hới)", "2–3 ngày làm việc"],
            ["Tỉnh, thành khác", "3–5 ngày làm việc"],
          ],
        },
        body: [
          "Thời gian tính từ khi nhân viên xác nhận đơn và khách đã thanh toán (nếu thanh toán trước).",
          "Ngày lễ, Tết hoặc thời tiết xấu có thể giao chậm hơn — nhân viên sẽ báo trước qua Zalo.",
        ],
      },
      {
        h: "4. Phí vận chuyển",
        body: [
          "Đơn hàng từ 2.000.000đ trở lên: miễn phí vận chuyển.",
          "Đơn hàng dưới 2.000.000đ: phí 55.000đ.",
          "Thanh toán khi nhận hàng (COD): áp dụng theo xác nhận của nhân viên khi đặt hàng.",
          "Đệm và sản phẩm cồng kềnh có thể phát sinh phụ phí vận chuyển / lắp đặt — nhân viên báo cụ thể khi xác nhận đơn.",
        ],
      },
      {
        h: "5. Kiểm tra hàng khi nhận",
        body: [
          "Khách kiểm tra số lượng, mẫu mã, kích cỡ và tình trạng sản phẩm ngay khi nhận hàng.",
          "Nếu phát hiện sai sót hoặc hư hỏng do vận chuyển, báo ngay cho nhân viên giao hàng và nhắn Zalo cho showroom để được xử lý theo Chính sách đổi trả.",
        ],
      },
      {
        h: "6. Giờ giao hàng",
        body: [
          "Giao hàng từ thứ Hai đến thứ Bảy trong giờ hành chính.",
          "Khách cần giao ngoài giờ, nhắn Zalo để showroom sắp xếp.",
        ],
      },
    ],
  },

  {
    slug: "chinh-sach-bao-mat",
    title: "Chính sách bảo mật",
    desc: "Cách Điệp Xuân thu thập, sử dụng và bảo vệ thông tin cá nhân của khách hàng.",
    intro:
      "Điệp Xuân thu thập thông tin tối thiểu cần thiết để xử lý đơn hàng và chăm sóc khách hàng. Chúng tôi không bán hoặc trao đổi thông tin khách hàng cho bên thứ ba vì mục đích thương mại.",
    sections: [
      {
        h: "1. Thông tin chúng tôi thu thập",
        body: [
          "Họ tên, số điện thoại, địa chỉ giao hàng — khi khách đặt hàng qua Zalo hoặc tại showroom.",
          "Nội dung trao đổi qua Zalo liên quan đến đơn hàng.",
          "Thông tin kỹ thuật khi truy cập website: loại thiết bị, trình duyệt (không định danh cá nhân).",
        ],
      },
      {
        h: "2. Mục đích sử dụng",
        body: [
          "Xử lý đơn hàng, giao hàng, bảo hành, đổi trả.",
          "Liên hệ xác nhận thông tin đơn hàng.",
          "Thông báo về sản phẩm hoặc chương trình khách hàng đã đồng ý nhận.",
        ],
      },
      {
        h: "3. Bảo vệ thông tin",
        body: [
          "Thông tin được lưu trong hệ thống nội bộ, chỉ nhân viên có trách nhiệm truy cập.",
          "Không chia sẻ cho bên thứ ba, trừ khi cần thiết để giao hàng (đơn vị vận chuyển) hoặc theo yêu cầu của cơ quan có thẩm quyền.",
        ],
      },
      {
        h: "4. Quyền của khách hàng",
        body: [
          "Yêu cầu xem, sửa hoặc xoá thông tin cá nhân đã cung cấp.",
          "Từ chối nhận thông báo tiếp thị bất kỳ lúc nào.",
          "Liên hệ Zalo hoặc hotline để thực hiện các quyền trên.",
        ],
      },
      {
        h: "5. Cookie và công cụ phân tích",
        body: [
          "Website hiện không dùng cookie theo dõi và không chạy công cụ phân tích bên thứ ba.",
          "Nếu thay đổi trong tương lai, chính sách này sẽ được cập nhật trước khi áp dụng.",
        ],
      },
    ],
  },

  {
    slug: "dieu-khoan-dich-vu",
    title: "Điều khoản dịch vụ",
    desc: "Điều khoản sử dụng website và giao dịch mua hàng tại Điệp Xuân.",
    intro:
      "Khi sử dụng website hoặc đặt hàng tại Điệp Xuân, khách hàng đồng ý với các điều khoản dưới đây.",
    sections: [
      {
        h: "1. Phạm vi website",
        body: [
          "Website giới thiệu thông tin sản phẩm và công ty. Không có chức năng đặt hàng trực tuyến.",
          "Thông tin sản phẩm (tên, giá, mô tả, ảnh) được tổng hợp từ website của các nhãn hàng DreamLand và Everon.",
          "Giá hiển thị mang tính tham khảo. Giá áp dụng là giá nhân viên xác nhận khi đặt hàng.",
        ],
      },
      {
        h: "2. Đặt hàng và xác nhận",
        body: [
          "Đơn hàng được xác lập khi khách nhắn Zalo hoặc gọi hotline và nhân viên xác nhận.",
          "Thông tin đơn hàng do nhân viên xác nhận là căn cứ xử lý.",
          "Điệp Xuân có thể từ chối đơn nếu thông tin không đầy đủ hoặc có dấu hiệu bất thường.",
        ],
      },
      {
        h: "3. Giá và thanh toán",
        body: [
          "Giá tính bằng Việt Nam Đồng (VND), đã bao gồm thuế theo quy định.",
          "Hình thức thanh toán: trả trước hoặc khi nhận hàng (COD), theo xác nhận của nhân viên.",
          "Giá có thể thay đổi mà không báo trước; giá áp dụng là giá tại thời điểm nhân viên xác nhận đơn.",
        ],
      },
      {
        h: "4. Trách nhiệm",
        body: [
          "Điệp Xuân chịu trách nhiệm về chất lượng sản phẩm theo chính sách bảo hành.",
          "Khách hàng chịu trách nhiệm cung cấp thông tin chính xác để giao hàng.",
          "Với sản phẩm do nhà sản xuất khác cung cấp, điều kiện bảo hành theo công bố của nhà sản xuất đó.",
        ],
      },
      {
        h: "5. Giải quyết tranh chấp",
        body: [
          "Ưu tiên thương lượng trực tiếp qua Zalo hoặc tại showroom.",
          "Trường hợp không đạt thoả thuận, áp dụng pháp luật Việt Nam hiện hành.",
        ],
      },
    ],
  },

  {
    slug: "huong-dan-mua-hang",
    title: "Hướng dẫn mua hàng",
    desc: "Cách đặt hàng, thanh toán và nhận hàng tại Điệp Xuân.",
    intro:
      "Điệp Xuân không bán hàng trực tiếp trên website. Khách đặt hàng qua Zalo hoặc hotline, nhân viên xác nhận rồi giao hàng.",
    sections: [
      {
        h: "1. Các bước đặt hàng",
        steps: [
          "Chọn sản phẩm: xem trên website này, hoặc tại website của từng nhãn hàng.",
          "Nhắn Zalo hoặc gọi hotline 0363 089 565, cho biết mã sản phẩm và kích thước mong muốn.",
          "Nhân viên xác nhận còn hàng, giá, phí vận chuyển và thời gian giao.",
          "Xác nhận đơn và chọn hình thức thanh toán.",
          "Nhận hàng và kiểm tra theo hướng dẫn ở Chính sách vận chuyển.",
        ],
      },
      {
        h: "2. Hình thức thanh toán",
        body: [
          "Thanh toán khi nhận hàng (COD).",
          "Chuyển khoản trước (nhân viên cung cấp thông tin tài khoản khi xác nhận đơn).",
        ],
      },
      {
        h: "3. Mua tại showroom",
        body: [
          "Khách có thể đến trực tiếp showroom để xem hàng và mua.",
          "Giờ mở cửa: 07:30–21:00 hằng ngày.",
        ],
      },
      {
        h: "4. Cần hỗ trợ",
        body: [
          "Nhắn Zalo hoặc gọi hotline 0363 089 565 trong giờ mở cửa.",
          "Xem thêm Câu hỏi thường gặp.",
        ],
      },
    ],
  },

  {
    slug: "cau-hoi-thuong-gap",
    title: "Câu hỏi thường gặp",
    desc: "Giải đáp các câu hỏi thường gặp về đặt hàng, giao hàng, bảo hành và đổi trả.",
    intro: "Một số câu hỏi khách hàng thường gặp khi mua hàng tại Điệp Xuân.",
    faq: [
      {
        q: "Website có đặt hàng trực tuyến được không?",
        a: "Không. Website chỉ giới thiệu thông tin. Khách đặt hàng qua Zalo hoặc hotline 0363 089 565.",
      },
      {
        q: "Giá trên website có phải giá cuối cùng?",
        a: "Giá hiển thị được tổng hợp từ website các nhãn hàng và mang tính tham khảo. Giá áp dụng là giá nhân viên xác nhận khi đặt hàng.",
      },
      {
        q: "Có giao hàng ra ngoài Quảng Bình, Quảng Trị không?",
        a: "Có. Các tỉnh thành khác giao qua đối tác vận chuyển, thời gian 3–5 ngày làm việc.",
      },
      {
        q: "Phí vận chuyển bao nhiêu?",
        a: "Miễn phí cho đơn từ 2.000.000đ. Đơn dưới 2.000.000đ: 55.000đ. Đệm và sản phẩm cồng kềnh có thể phát sinh phụ phí.",
      },
      {
        q: "Đổi hàng được không?",
        a: "Có, trong các trường hợp giao sai, lỗi nhà sản xuất hoặc hư hỏng do vận chuyển. Xem Chính sách đổi trả để biết điều kiện và thời hạn.",
      },
      {
        q: "Sản phẩm có bảo hành không?",
        a: "Sản phẩm có ghi rõ thời hạn bảo hành được bảo hành theo công bố của nhà sản xuất. Xem Chính sách bảo hành.",
      },
      {
        q: "Có thể xem hàng trước khi mua không?",
        a: "Có. Khách đến trực tiếp showroom 241 Trần Hưng Đạo hoặc MG15 Shophouse Vincom, Đồng Hới.",
      },
      {
        q: "Showroom mở cửa mấy giờ?",
        a: "07:30–21:00 hằng ngày, kể cả cuối tuần.",
      },
    ],
  },

  {
    slug: "he-thong-cua-hang",
    title: "Hệ thống cửa hàng",
    desc: "Địa chỉ, giờ mở cửa và số điện thoại các showroom của Điệp Xuân tại Đồng Hới, Quảng Bình.",
    intro:
      "Trụ sở chính và các showroom của Điệp Xuân tại thành phố Đồng Hới. Giờ mở cửa 07:30–21:00 hằng ngày.",
    locations: true,
    sections: [
      {
        h: "Vai trò từng địa điểm",
        table: {
          head: ["Địa điểm", "Vai trò"],
          rows: [
            [
              "241 Trần Hưng Đạo",
              "Trụ sở chính — văn phòng liên hệ và showroom. Nơi tiếp nhận bảo hành, đổi trả.",
            ],
            [
              "110 Lý Thường Kiệt",
              "Showroom DreamLand. Địa chỉ tiền thân từ 1991; sau khi lập trụ sở tại 241 Trần Hưng Đạo, nơi đây thành showroom DreamLand.",
            ],
            [
              "MG15 Shophouse Vincom",
              "Showroom Everon.",
            ],
          ],
        },
      },
      {
        h: "Khu vực phục vụ",
        body: [
          "Quảng Trị, Quảng Bình và Thừa Thiên Huế.",
          "Các tỉnh thành khác: giao qua đối tác vận chuyển.",
        ],
      },
    ],
  },
];
