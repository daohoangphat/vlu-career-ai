// Tầng Dữ liệu Khởi tạo Đa ngành Mở rộng (Skills, Courses/CLOs, Job Roles/JDs, Resources, Demo Users & Initial Feedbacks)
// Tách riêng khỏi danh mục Khoa/Ngành (majors.js) và Bộ quản lý trạng thái (store.js).

export const EXTRA_MAJOR_SKILLS = [
  // === QUẢN TRỊ KINH DOANH & DIGITAL MARKETING ===
  {
    id: 'ESCO_mkt101',
    majorId: 'qtkd_mkt',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Lập kế hoạch & Triển khai Digital Marketing đa kênh (SEO/SEM/Social)',
    nameEn: 'Multi-channel Digital Marketing & Performance Campaigns',
    description: 'Xây dựng chiến dịch truyền thông số trên Facebook, TikTok, Google Ads, tối ưu SEO/SEM và đo lường tỷ lệ chuyển đổi ROI/ROAS.',
    marketDemandPct: 68,
    keywords: ['digital marketing', 'seo', 'sem', 'google ads', 'facebook ads', 'tiktok', 'truyền thông số', 'quảng cáo', 'roas', 'content']
  },
  {
    id: 'ESCO_mkt102',
    majorId: 'qtkd_mkt',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Nghiên cứu thị trường & Phân tích hành vi người tiêu dùng',
    nameEn: 'Market Research & Consumer Behavior Analytics',
    description: 'Thiết kế khảo sát định tính/định lượng, phân tích đối thủ cạnh tranh, phân khúc khách hàng và thấu hiểu insight người tiêu dùng.',
    marketDemandPct: 54,
    keywords: ['nghiên cứu thị trường', 'hành vi người tiêu dùng', 'customer insight', 'khảo sát', 'phân khúc', 'thị trường', 'spss']
  },
  {
    id: 'ESCO_mkt103',
    majorId: 'qtkd_mkt',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Sáng tạo nội dung (Content Marketing) & Quản trị Thương hiệu',
    nameEn: 'Content Strategy, Copywriting & Brand Management',
    description: 'Định vị thương hiệu, viết bài chuẩn truyền thông (Copywriting/Storytelling), xây dựng lịch nội dung IMC và quản trị truyền thông mạng xã hội.',
    marketDemandPct: 64,
    keywords: ['content', 'copywriting', 'thương hiệu', 'brand', 'imc', 'storytelling', 'nội dung', 'social media']
  },
  {
    id: 'ONET_bus201',
    majorId: 'qtkd_mkt',
    framework: 'O*NET',
    domain: 'ba_process',
    nameVi: 'Phát triển kinh doanh, Đàm phán thương mại & Quản trị CRM',
    nameEn: 'Business Development, Sales Negotiation & CRM Operations',
    description: 'Tìm kiếm khách hàng B2B/B2C, tư vấn giải pháp, đàm phán hợp đồng, chăm sóc khách hàng và quản lý phễu bán hàng trên hệ thống CRM.',
    marketDemandPct: 61,
    keywords: ['kinh doanh', 'bán hàng', 'sales', 'crm', 'đàm phán', 'khách hàng', 'b2b', 'thương mại', 'chốt sale']
  },
  {
    id: 'ESCO_ecom01',
    majorId: 'qtkd_mkt',
    framework: 'ESCO',
    domain: 'sys_cloud',
    nameVi: 'Vận hành Sàn Thương mại Điện tử & Công cụ Martech (GA4/Shopee/TikTok Shop)',
    nameEn: 'E-Commerce Store Operations & Marketing Analytics Tools',
    description: 'Quản trị gian hàng Shopee/Lazada/TikTok Shop, tối ưu chuyển đổi trang sản phẩm, livestream thương mại và đọc báo cáo Google Analytics 4.',
    marketDemandPct: 52,
    keywords: ['thương mại điện tử', 'ecommerce', 'shopee', 'lazada', 'tiktok shop', 'ga4', 'google analytics', 'martech']
  },
  {
    id: 'ONET_strat01',
    majorId: 'qtkd_mkt',
    framework: 'O*NET',
    domain: 'math_analytics',
    nameVi: 'Hoạch định chiến lược kinh doanh & Quản trị dự án vận hành',
    nameEn: 'Strategic Business Planning & Operations Management',
    description: 'Phân tích SWOT/PESTEL, lập kế hoạch kinh doanh, quản trị chuỗi cung ứng cơ bản và kiểm soát KPI mục tiêu phòng ban.',
    marketDemandPct: 49,
    keywords: ['chiến lược', 'quản trị kinh doanh', 'swot', 'vận hành', 'chuỗi cung ứng', 'kpi', 'lập kế hoạch']
  },

  // === TÀI CHÍNH – NGÂN HÀNG & KẾ TOÁN – KIỂM TOÁN ===
  {
    id: 'ESCO_acc101',
    majorId: 'tc_kt',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Hạch toán Kế toán tài chính & Lập Báo cáo tài chính (VAS / IFRS)',
    nameEn: 'Financial Accounting & Financial Statement Preparation (VAS/IFRS)',
    description: 'Định khoản nghiệp vụ kinh tế phát sinh, ghi sổ kế toán, đối chiếu công nợ và lập bộ Báo cáo tài chính theo chuẩn mực VAS/IFRS.',
    marketDemandPct: 74,
    keywords: ['kế toán', 'báo cáo tài chính', 'hạch toán', 'vas', 'ifrs', 'công nợ', 'sổ sách', 'kế toán tổng hợp']
  },
  {
    id: 'ESCO_tax102',
    majorId: 'tc_kt',
    framework: 'ESCO',
    domain: 'ba_process',
    nameVi: 'Kê khai Thuế, Quyết toán thuế & Tuân thủ Pháp luật Tài chính',
    nameEn: 'Tax Compliance, VAT/CIT/PIT Filing & Financial Regulations',
    description: 'Thực hiện kê khai thuế GTGT, TNDN, TNCN, hóa đơn điện tử, quyết toán thuế định kỳ và kiểm soát rủi ro tuân thủ pháp lý.',
    marketDemandPct: 66,
    keywords: ['thuế', 'kê khai thuế', 'gtgt', 'tndn', 'tncn', 'hóa đơn điện tử', 'quyết toán', 'luật thuế', 'kiểm toán']
  },
  {
    id: 'ESCO_fin201',
    majorId: 'tc_kt',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Phân tích Tài chính Doanh nghiệp, Dòng tiền & Thẩm định Đầu tư',
    nameEn: 'Corporate Financial Analysis, Cashflow Modeling & Valuation',
    description: 'Phân tích tỷ số tài chính (ROE, ROA, biên lợi nhuận), lập kế hoạch dòng tiền, định giá dự án đầu tư (NPV, IRR) trên Excel nâng cao.',
    marketDemandPct: 63,
    keywords: ['phân tích tài chính', 'dòng tiền', 'cashflow', 'npv', 'irr', 'định giá', 'tài chính doanh nghiệp', 'đầu tư', 'ngân hàng', 'tín dụng']
  },
  {
    id: 'ESCO_accsoft01',
    majorId: 'tc_kt',
    framework: 'ESCO',
    domain: 'sys_cloud',
    nameVi: 'Sử dụng Phần mềm Kế toán (MISA / Bravo / SAP FI) & Excel Tài chính',
    nameEn: 'Accounting Software (MISA/SAP) & Advanced Financial Excel',
    description: 'Thành thạo nhập liệu, kết chuyển trên phần mềm MISA/FAST/SAP FI và sử dụng PivotTable, VLOOKUP/XLOOKUP, Macro trong kế toán - tài chính.',
    marketDemandPct: 71,
    keywords: ['misa', 'fast', 'sap', 'excel', 'phần mềm kế toán', 'pivot', 'xlookup', 'kế toán máy']
  },
  {
    id: 'ONET_audit01',
    majorId: 'tc_kt',
    framework: 'O*NET',
    domain: 'math_analytics',
    nameVi: 'Kiểm soát nội bộ, Kiểm toán & Quản trị rủi ro tín dụng',
    nameEn: 'Internal Control, Auditing Procedures & Credit Risk Assessment',
    description: 'Đánh giá hệ thống kiểm soát nội bộ, thực hiện thủ tục kiểm toán chứng từ, thẩm định hồ sơ tín dụng và phòng ngừa gian lận tài chính.',
    marketDemandPct: 55,
    keywords: ['kiểm toán', 'kiểm soát nội bộ', 'rủi ro', 'tín dụng', 'thẩm định', 'ngân hàng', 'chứng từ']
  },

  // === DU LỊCH – KHÁCH SẠN & TRUYỀN THÔNG PR ===
  {
    id: 'ESCO_tour101',
    majorId: 'dl_tt',
    framework: 'ESCO',
    domain: 'ba_process',
    nameVi: 'Thiết kế chương trình Tour, Điều hành Lữ hành & Nghiệp vụ Hướng dẫn',
    nameEn: 'Tour Itinerary Design, Travel Operations & Tour Guiding',
    description: 'Xây dựng chương trình du lịch trong và ngoài nước, tính giá tour, điều phối dịch vụ vận chuyển - lưu trú và xử lý tình huống đoàn khách.',
    marketDemandPct: 62,
    keywords: ['du lịch', 'lữ hành', 'điều hành tour', 'hướng dẫn viên', 'tính giá tour', 'tour', 'travel']
  },
  {
    id: 'ESCO_hosp102',
    majorId: 'dl_tt',
    framework: 'ESCO',
    domain: 'sys_cloud',
    nameVi: 'Quản trị Vận hành Khách sạn – Nhà hàng & Hệ thống PMS / OTA',
    nameEn: 'Hotel & F&B Operations Management (PMS/Opera/Booking OTA)',
    description: 'Quản lý nghiệp vụ Tiền sảnh (Front Office), Buồng phòng, F&B, vận hành phần mềm PMS (Opera/Smile) và kênh đặt phòng OTA (Booking, Agoda).',
    marketDemandPct: 59,
    keywords: ['khách sạn', 'nhà hàng', 'front office', 'lễ tân', 'f&b', 'pms', 'opera', 'ota', 'lưu trú', 'hospitality']
  },
  {
    id: 'ESCO_pr201',
    majorId: 'dl_tt',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Quan hệ Công chúng (PR), Quan hệ Báo chí & Quản trị Khủng hoảng truyền thông',
    nameEn: 'Public Relations, Media Relations & Crisis Communication',
    description: 'Soạn thảo thông cáo báo chí, xây dựng mạng lưới KOL/KOC & báo chí, lập kế hoạch PR thương hiệu và xử lý khủng hoảng truyền thông.',
    marketDemandPct: 57,
    keywords: ['quan hệ công chúng', 'pr', 'thông cáo báo chí', 'báo chí', 'kol', 'koc', 'khủng hoảng truyền thông', 'truyền thông']
  },
  {
    id: 'ESCO_event01',
    majorId: 'dl_tt',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Tổ chức Sự kiện (Event/MICE), Kịch bản Chương trình & Điều phối sản xuất',
    nameEn: 'Event & MICE Planning, Scriptwriting & On-site Production',
    description: 'Lên ý tưởng concept sự kiện, lập dự toán ngân sách, viết kịch bản MC/timeline, làm việc với nhà cung cấp âm thanh ánh sáng và điều phối hiện trường.',
    marketDemandPct: 53,
    keywords: ['sự kiện', 'event', 'mice', 'kịch bản', 'điều phối', 'tổ chức sự kiện', 'activation']
  },

  // === THIẾT KẾ ĐỒ HỌA & TRUYỀN THÔNG ĐA PHƯƠNG TIỆN ===
  {
    id: 'ESCO_des101',
    majorId: 'tk_nt',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Thiết kế Nhận diện Thương hiệu, Typography & Ấn phẩm Truyền thông',
    nameEn: 'Brand Identity Design, Typography & Visual Communication',
    description: 'Thiết kế logo, bộ quy chuẩn thương hiệu (Brand Guidelines), poster, bao bì sản phẩm, dàn trang ấn phẩm số & in ấn.',
    marketDemandPct: 69,
    keywords: ['thiết kế đồ họa', 'graphic design', 'nhận diện thương hiệu', 'logo', 'typography', 'poster', 'bao bì', 'layout', 'bố cục']
  },
  {
    id: 'ESCO_des102',
    majorId: 'tk_nt',
    framework: 'ESCO',
    domain: 'sys_cloud',
    nameVi: 'Thành thạo Công cụ Thiết kế Chuyên nghiệp (Illustrator, Photoshop, InDesign)',
    nameEn: 'Adobe Creative Suite Mastery (Photoshop, Illustrator, InDesign)',
    description: 'Xử lý hình ảnh, vẽ minh họa vector, chỉnh màu kỹ thuật số và xuất file chuẩn in ấn / truyền thông đa nền tảng.',
    marketDemandPct: 75,
    keywords: ['photoshop', 'illustrator', 'indesign', 'adobe', 'chỉnh ảnh', 'vector', 'minh họa', '2d']
  },
  {
    id: 'ESCO_motion01',
    majorId: 'tk_nt',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Dựng phim, Motion Graphics & Sản xuất Video Đa phương tiện (Premiere / After Effects)',
    nameEn: 'Video Editing, Motion Graphics & Multimedia Production',
    description: 'Quay dựng video thương mại, thiết kế chuyển động 2D/3D cơ bản bằng Premiere Pro, After Effects, CapCut Pro phục vụ truyền thông số.',
    marketDemandPct: 58,
    keywords: ['premiere', 'after effects', 'motion', 'dựng phim', 'video', 'animation', 'multimedia', 'đa phương tiện']
  },

  // === NGOẠI NGỮ & KỸ NĂNG LIÊN NGÀNH TOÀN TRƯỜNG ===
  {
    id: 'ONET_eng01',
    majorId: 'ALL',
    framework: 'O*NET',
    domain: 'soft_skills',
    nameVi: 'Tiếng Anh thương mại & Giao tiếp chuyên ngành quốc tế',
    nameEn: 'Business English & Professional Cross-cultural Communication',
    description: 'Sử dụng tiếng Anh giao tiếp, viết email công việc, đọc tài liệu chuyên môn và làm việc trong môi trường doanh nghiệp đa quốc gia (IELTS/TOEIC).',
    marketDemandPct: 65,
    keywords: ['tiếng anh', 'english', 'toeic', 'ielts', 'ngoại ngữ', 'giao tiếp quốc tế', 'song ngữ']
  }
];

export const EXTRA_MAJOR_COURSES = [
  {
    code: '71MKTG30103',
    majorId: 'qtkd_mkt',
    name: 'Marketing căn bản và Chiến lược thương hiệu',
    credits: 3,
    semester: 'HK2',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71MKTG30103.CLO1', bloom: 'Hiểu', text: 'Phân tích mô hình Marketing Mix (4Ps/7Ps), phân khúc thị trường (STP) và định vị thương hiệu.' },
      { id: '71MKTG30103.CLO2', bloom: 'Vận dụng', text: 'Xây dựng kế hoạch nội dung truyền thông thương hiệu tích hợp (IMC) cho sản phẩm thực tế.' }
    ]
  },
  {
    code: '71MKTG40203',
    majorId: 'qtkd_mkt',
    name: 'Digital Marketing và Quảng cáo trực tuyến',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71MKTG40203.CLO1', bloom: 'Vận dụng', text: 'Thiết lập và tối ưu chiến dịch SEO, Google Ads, Facebook/TikTok Ads theo ngân sách và KPI chuyển đổi.' },
      { id: '71MKTG40203.CLO2', bloom: 'Phân tích', text: 'Đo lường hiệu quả chiến dịch số qua Google Analytics (GA4) và vận hành gian hàng Thương mại điện tử.' }
    ]
  },
  {
    code: '71MKTG30503',
    majorId: 'qtkd_mkt',
    name: 'Nghiên cứu thị trường và Hành vi khách hàng',
    credits: 3,
    semester: 'HK3',
    group: 'Chuyên ngành',
    clos: [
      { id: '71MKTG30503.CLO1', bloom: 'Phân tích', text: 'Thiết kế bảng hỏi khảo sát, xử lý dữ liệu nghiên cứu thị trường và giải mã insight người tiêu dùng.' },
      { id: '71MKTG30503.CLO2', bloom: 'Đánh giá', text: 'Thuyết trình báo cáo phân tích thị trường và đề xuất chiến lược kinh doanh trước hội đồng.' }
    ]
  },
  {
    code: '71BUSI30403',
    majorId: 'qtkd_mkt',
    name: 'Quản trị bán hàng, Đàm phán và CRM',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71BUSI30403.CLO1', bloom: 'Vận dụng', text: 'Thực hành kỹ năng đàm phán thương mại B2B/B2C, xây dựng kịch bản bán hàng và quản lý phễu khách hàng CRM.' },
      { id: '71BUSI30403.CLO2', bloom: 'Phân tích', text: 'Lập kế hoạch kinh doanh, dự báo doanh số và phối hợp nhóm triển khai dự án thương mại.' }
    ]
  },
  {
    code: '71ACCT30103',
    majorId: 'tc_kt',
    name: 'Kế toán tài chính doanh nghiệp 1 & 2',
    credits: 3,
    semester: 'HK3',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ACCT30103.CLO1', bloom: 'Vận dụng', text: 'Định khoản chuẩn xác các nghiệp vụ kế toán doanh nghiệp và lập bộ Báo cáo tài chính theo chuẩn VAS/IFRS.' },
      { id: '71ACCT30103.CLO2', bloom: 'Vận dụng', text: 'Thực hành sổ sách và kết chuyển số liệu trên phần mềm kế toán MISA / Excel tài chính.' }
    ]
  },
  {
    code: '71ACCT40303',
    majorId: 'tc_kt',
    name: 'Thuế và Kế toán thuế thực hành',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ACCT40303.CLO1', bloom: 'Vận dụng', text: 'Lập tờ khai và quyết toán thuế GTGT, TNDN, TNCN cùng quản lý hóa đơn điện tử đúng quy định pháp luật.' },
      { id: '71ACCT40303.CLO2', bloom: 'Đánh giá', text: 'Nhận diện sai sót chứng từ kế toán và kiểm soát rủi ro tuân thủ thuế cho doanh nghiệp.' }
    ]
  },
  {
    code: '71FINA40103',
    majorId: 'tc_kt',
    name: 'Phân tích Tài chính Doanh nghiệp và Đầu tư',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71FINA40103.CLO1', bloom: 'Phân tích', text: 'Phân tích chuyên sâu báo cáo tài chính, dòng tiền (Cashflow) và thẩm định hiệu quả dự án đầu tư NPV/IRR.' },
      { id: '71FINA40103.CLO2', bloom: 'Đánh giá', text: 'Đánh giá rủi ro tín dụng, kiểm soát nội bộ và trình bày khuyến nghị tài chính.' }
    ]
  },
  {
    code: '71TOUR30203',
    majorId: 'dl_tt',
    name: 'Thiết kế và Điều hành Chương trình Du lịch',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71TOUR30203.CLO1', bloom: 'Vận dụng', text: 'Thiết kế lịch trình tour, chiết tính giá thành tour và điều hành dịch vụ lữ hành thực tế.' },
      { id: '71TOUR30203.CLO2', bloom: 'Vận dụng', text: 'Giao tiếp tiếng Anh du lịch và xử lý tình huống phát sinh phục vụ đoàn khách quốc tế.' }
    ]
  },
  {
    code: '71HOSP30503',
    majorId: 'dl_tt',
    name: 'Quản trị Tiền sảnh Khách sạn và Dịch vụ Lưu trú',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71HOSP30503.CLO1', bloom: 'Vận dụng', text: 'Thực hành quy trình đón tiếp khách sạn, vận hành hệ thống quản lý PMS/Opera và kênh OTA.' }
    ]
  },
  {
    code: '71PRCO40103',
    majorId: 'dl_tt',
    name: 'Quan hệ Công chúng (PR) và Tổ chức Sự kiện',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71PRCO40103.CLO1', bloom: 'Sáng tạo', text: 'Soạn thảo thông cáo báo chí, lập kế hoạch truyền thông PR và kịch bản xử lý khủng hoảng.' },
      { id: '71PRCO40103.CLO2', bloom: 'Sáng tạo', text: 'Lập đề án, dự toán và trực tiếp điều phối sản xuất một sự kiện truyền thông / MICE hoàn chỉnh.' }
    ]
  },
  {
    code: '71DESI30103',
    majorId: 'tk_nt',
    name: 'Thiết kế Nhận diện Thương hiệu và Nghệ thuật Chữ',
    credits: 3,
    semester: 'HK3',
    group: 'Chuyên ngành',
    clos: [
      { id: '71DESI30103.CLO1', bloom: 'Sáng tạo', text: 'Thiết kế hoàn chỉnh hệ thống nhận diện thương hiệu (Logo, Typography, Brand Guidelines, Bao bì).' },
      { id: '71DESI30103.CLO2', bloom: 'Vận dụng', text: 'Sử dụng thành thạo Adobe Illustrator, Photoshop và InDesign chuẩn kỹ thuật in ấn và kỹ thuật số.' }
    ]
  },
  {
    code: '71DESI40403',
    majorId: 'tk_nt',
    name: 'Thiết kế Giao diện UI/UX và Đồ họa Động (Motion)',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71DESI40403.CLO1', bloom: 'Sáng tạo', text: 'Thiết kế Wireframe, Design System và Prototype tương tác sản phẩm số trên Figma.' },
      { id: '71DESI40403.CLO2', bloom: 'Vận dụng', text: 'Sản xuất video truyền thông và đồ họa chuyển động Motion Graphics bằng Premiere & After Effects.' }
    ]
  }
];

export const EXTRA_CLO_MAPPINGS = [
  { id: 'MX01', cloId: '71MKTG30103.CLO1', skillId: 'ONET_strat01', level: 2, confidence: 0.90, model: 'e5+gemini', status: 'approved', reason: 'Phân tích STP và chiến lược Marketing Mix cho thương hiệu.' },
  { id: 'MX02', cloId: '71MKTG30103.CLO2', skillId: 'ESCO_mkt103', level: 3, confidence: 0.94, model: 'e5+gemini', status: 'approved', reason: 'Xây dựng trực tiếp kế hoạch Content Marketing và truyền thông IMC.' },
  { id: 'MX03', cloId: '71MKTG40203.CLO1', skillId: 'ESCO_mkt101', level: 3, confidence: 0.96, model: 'e5+gemini', status: 'approved', reason: 'Triển khai thực chiến SEO, Google Ads, Facebook/TikTok Ads.' },
  { id: 'MX04', cloId: '71MKTG40203.CLO2', skillId: 'ESCO_ecom01', level: 3, confidence: 0.92, model: 'e5+gemini', status: 'approved', reason: 'Đo lường GA4 và vận hành sàn Thương mại điện tử.' },
  { id: 'MX05', cloId: '71MKTG30503.CLO1', skillId: 'ESCO_mkt102', level: 3, confidence: 0.95, model: 'e5+gemini', status: 'approved', reason: 'Thiết kế khảo sát và phân tích dữ liệu hành vi khách hàng.' },
  { id: 'MX06', cloId: '71MKTG30503.CLO2', skillId: 'ONET_2A1B', level: 3, confidence: 0.88, model: 'e5+gemini', status: 'approved', reason: 'Thuyết trình báo cáo chiến lược nghiên cứu thị trường.' },
  { id: 'MX07', cloId: '71BUSI30403.CLO1', skillId: 'ONET_bus201', level: 3, confidence: 0.94, model: 'e5+gemini', status: 'approved', reason: 'Đàm phán thương mại và quản lý hệ thống khách hàng CRM.' },
  { id: 'MX08', cloId: '71BUSI30403.CLO2', skillId: 'ONET_strat01', level: 3, confidence: 0.89, model: 'e5+gemini', status: 'approved', reason: 'Lập kế hoạch kinh doanh và dự báo doanh số vận hành.' },
  { id: 'MX09', cloId: '71ACCT30103.CLO1', skillId: 'ESCO_acc101', level: 3, confidence: 0.96, model: 'e5+gemini', status: 'approved', reason: 'Hạch toán kế toán và lập Báo cáo tài chính chuẩn VAS/IFRS.' },
  { id: 'MX10', cloId: '71ACCT30103.CLO2', skillId: 'ESCO_accsoft01', level: 3, confidence: 0.93, model: 'e5+gemini', status: 'approved', reason: 'Thực hành phần mềm kế toán MISA và Excel tài chính.' },
  { id: 'MX11', cloId: '71ACCT40303.CLO1', skillId: 'ESCO_tax102', level: 3, confidence: 0.95, model: 'e5+gemini', status: 'approved', reason: 'Kê khai và quyết toán thuế GTGT, TNDN, TNCN và hóa đơn điện tử.' },
  { id: 'MX12', cloId: '71ACCT40303.CLO2', skillId: 'ONET_audit01', level: 2, confidence: 0.87, model: 'e5+gemini', status: 'approved', reason: 'Kiểm soát sai sót chứng từ và rủi ro tuân thủ.' },
  { id: 'MX13', cloId: '71FINA40103.CLO1', skillId: 'ESCO_fin201', level: 3, confidence: 0.95, model: 'e5+gemini', status: 'approved', reason: 'Phân tích dòng tiền và thẩm định đầu tư NPV/IRR.' },
  { id: 'MX14', cloId: '71FINA40103.CLO2', skillId: 'ONET_audit01', level: 3, confidence: 0.90, model: 'e5+gemini', status: 'approved', reason: 'Đánh giá rủi ro tín dụng và kiểm soát nội bộ.' },
  { id: 'MX15', cloId: '71TOUR30203.CLO1', skillId: 'ESCO_tour101', level: 3, confidence: 0.95, model: 'e5+gemini', status: 'approved', reason: 'Thiết kế lịch trình, tính giá và điều hành chương trình tour.' },
  { id: 'MX16', cloId: '71TOUR30203.CLO2', skillId: 'ONET_eng01', level: 3, confidence: 0.89, model: 'e5+gemini', status: 'approved', reason: 'Giao tiếp tiếng Anh chuyên ngành du lịch quốc tế.' },
  { id: 'MX17', cloId: '71HOSP30503.CLO1', skillId: 'ESCO_hosp102', level: 3, confidence: 0.94, model: 'e5+gemini', status: 'approved', reason: 'Quản trị tiền sảnh khách sạn và phần mềm PMS/OTA.' },
  { id: 'MX18', cloId: '71PRCO40103.CLO1', skillId: 'ESCO_pr201', level: 3, confidence: 0.95, model: 'e5+gemini', status: 'approved', reason: 'Soạn thông cáo báo chí, kế hoạch PR và xử lý khủng hoảng.' },
  { id: 'MX19', cloId: '71PRCO40103.CLO2', skillId: 'ESCO_event01', level: 3, confidence: 0.94, model: 'e5+gemini', status: 'approved', reason: 'Lập đề án và điều phối tổ chức sự kiện thực tế.' },
  { id: 'MX20', cloId: '71DESI30103.CLO1', skillId: 'ESCO_des101', level: 3, confidence: 0.96, model: 'e5+gemini', status: 'approved', reason: 'Thiết kế bộ nhận diện thương hiệu, Typography và ấn phẩm.' },
  { id: 'MX21', cloId: '71DESI30103.CLO2', skillId: 'ESCO_des102', level: 3, confidence: 0.95, model: 'e5+gemini', status: 'approved', reason: 'Sử dụng thành thạo bộ công cụ Adobe Illustrator, Photoshop, InDesign.' },
  { id: 'MX22', cloId: '71DESI40403.CLO1', skillId: 'ESCO_ux01', level: 3, confidence: 0.93, model: 'e5+gemini', status: 'approved', reason: 'Thiết kế giao diện UI/UX và Prototype trên Figma.' },
  { id: 'MX23', cloId: '71DESI40403.CLO2', skillId: 'ESCO_motion01', level: 3, confidence: 0.94, model: 'e5+gemini', status: 'approved', reason: 'Dựng phim và thiết kế đồ họa động Motion Graphics.' }
];

export const EXTRA_JOB_ROLES = [
  {
    id: 'digital_marketing',
    majorId: 'qtkd_mkt',
    title: 'Chuyên viên Digital Marketing & Tăng trưởng Thương mại điện tử',
    shortTitle: 'Digital Marketing Specialist',
    jdCount: 68,
    sources: { escoOnet: 2, topdev: 8, vietjobs: 58 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '10 – 20 triệu VNĐ',
    description: 'Lập kế hoạch và triển khai chiến dịch quảng cáo số (Facebook, TikTok, Google), sáng tạo nội dung thương hiệu, vận hành sàn TMĐT và tối ưu tỷ lệ chuyển đổi.',
    requiredSkills: [
      { skillId: 'ESCO_mkt101', requiredLevel: 2.4, prevalence: 94, essential: true },
      { skillId: 'ESCO_mkt103', requiredLevel: 2.3, prevalence: 89, essential: true },
      { skillId: 'ESCO_ecom01', requiredLevel: 2.0, prevalence: 76, essential: true },
      { skillId: 'ESCO_mkt102', requiredLevel: 2.0, prevalence: 72, essential: true },
      { skillId: 'ESCO_da303', requiredLevel: 1.8, prevalence: 54, essential: false },
      { skillId: 'ONET_2A1B', requiredLevel: 2.2, prevalence: 82, essential: false },
      { skillId: 'ONET_eng01', requiredLevel: 1.8, prevalence: 61, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:VNWORKS_401',
        source: 'VietnamWorks',
        title: 'Digital Marketing Executive (Performance & Social Content)',
        company: 'Công ty Cổ phần Truyền thông & Bán lẻ NovaBrand (TP.HCM)',
        level: 'Fresher',
        salary: '11 – 17 triệu',
        evidence: 'Lên kế hoạch IMC, chạy quảng cáo Facebook/TikTok/Google Ads, sáng tạo nội dung fanpage, đọc báo cáo Google Analytics 4 và phối hợp vận hành Shopee Mall.'
      }
    ]
  },
  {
    id: 'biz_dev_sales',
    majorId: 'qtkd_mkt',
    title: 'Chuyên viên Phát triển Kinh doanh & Quản trị Khách hàng (BD / Account)',
    shortTitle: 'Phát triển Kinh doanh (BD)',
    jdCount: 52,
    sources: { escoOnet: 2, topdev: 4, vietjobs: 46 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '11 – 24 triệu VNĐ (+ Hoa hồng)',
    description: 'Mở rộng đối tác khách hàng doanh nghiệp, tư vấn giải pháp thương mại, đàm phán hợp đồng, quản lý hệ thống CRM và phối hợp triển khai dự án.',
    requiredSkills: [
      { skillId: 'ONET_bus201', requiredLevel: 2.5, prevalence: 96, essential: true },
      { skillId: 'ONET_strat01', requiredLevel: 2.2, prevalence: 84, essential: true },
      { skillId: 'ESCO_mkt102', requiredLevel: 2.0, prevalence: 75, essential: true },
      { skillId: 'ONET_2A1B', requiredLevel: 2.4, prevalence: 92, essential: true },
      { skillId: 'ONET_eng01', requiredLevel: 2.0, prevalence: 68, essential: false },
      { skillId: 'ONET_2B2C', requiredLevel: 2.0, prevalence: 78, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:TOPCV_512',
        source: 'TopCV',
        title: 'Junior Business Development / Account Executive',
        company: 'Tập đoàn Giải pháp Thương mại Á Châu',
        level: 'Fresher',
        salary: '12 – 22 triệu',
        evidence: 'Khảo sát nhu cầu thị trường, tìm kiếm và đàm phán khách hàng B2B, quản trị dữ liệu CRM, giao tiếp thuyết trình tốt và tiếng Anh giao tiếp công việc.'
      }
    ]
  },
  {
    id: 'fin_accountant',
    majorId: 'tc_kt',
    title: 'Kế toán Tổng hợp / Chuyên viên Phân tích Tài chính – Kiểm toán',
    shortTitle: 'Kế toán & Phân tích Tài chính',
    jdCount: 61,
    sources: { escoOnet: 2, topdev: 0, vietjobs: 59 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '10 – 21 triệu VNĐ',
    description: 'Hạch toán nghiệp vụ kế toán, lập báo cáo tài chính VAS/IFRS, kê khai quyết toán thuế, phân tích dòng tiền doanh nghiệp và kiểm soát chứng từ trên MISA/SAP.',
    requiredSkills: [
      { skillId: 'ESCO_acc101', requiredLevel: 2.5, prevalence: 97, essential: true },
      { skillId: 'ESCO_tax102', requiredLevel: 2.3, prevalence: 88, essential: true },
      { skillId: 'ESCO_accsoft01', requiredLevel: 2.3, prevalence: 91, essential: true },
      { skillId: 'ESCO_fin201', requiredLevel: 2.1, prevalence: 79, essential: true },
      { skillId: 'ONET_audit01', requiredLevel: 2.0, prevalence: 67, essential: false },
      { skillId: 'ONET_2B1A', requiredLevel: 2.0, prevalence: 74, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:VNWORKS_608',
        source: 'VietnamWorks',
        title: 'Fresher / Junior General Accountant & Financial Analyst',
        company: 'Công ty TNHH Kiểm toán & Tư vấn Tài chính Thái Bình Dương',
        level: 'Fresher',
        salary: '11 – 18 triệu',
        evidence: 'Nắm vững chuẩn mực kế toán VAS, lập báo cáo tài chính, kê khai thuế GTGT/TNDN/TNCN, sử dụng thành thạo phần mềm MISA/SAP và Excel phân tích dòng tiền.'
      }
    ]
  },
  {
    id: 'tour_pr_event',
    majorId: 'dl_tt',
    title: 'Chuyên viên Điều hành Du lịch – Khách sạn / PR & Tổ chức Sự kiện',
    shortTitle: 'Du lịch, Khách sạn & PR-Event',
    jdCount: 49,
    sources: { escoOnet: 2, topdev: 0, vietjobs: 47 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '9 – 19 triệu VNĐ (+ Service Charge)',
    description: 'Thiết kế và điều hành tour lữ hành, quản trị tiền sảnh khách sạn quốc tế (PMS/OTA), hoặc phụ trách truyền thông PR báo chí và sản xuất sự kiện MICE.',
    requiredSkills: [
      { skillId: 'ESCO_tour101', requiredLevel: 2.2, prevalence: 82, essential: true },
      { skillId: 'ESCO_hosp102', requiredLevel: 2.2, prevalence: 78, essential: true },
      { skillId: 'ESCO_pr201', requiredLevel: 2.2, prevalence: 80, essential: true },
      { skillId: 'ESCO_event01', requiredLevel: 2.1, prevalence: 76, essential: true },
      { skillId: 'ONET_eng01', requiredLevel: 2.4, prevalence: 92, essential: true },
      { skillId: 'ONET_2A1B', requiredLevel: 2.2, prevalence: 88, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:HOTELJOB_702',
        source: 'HotelJob / TopCV',
        title: 'Chuyên viên Điều hành MICE Tour & Truyền thông Sự kiện',
        company: 'Saigon Heritage Travel & Hospitality Group',
        level: 'Fresher',
        salary: '10 – 18 triệu',
        evidence: 'Thiết kế tour MICE, điều phối dịch vụ lưu trú khách sạn/OTA, viết thông cáo PR sự kiện, điều phối chương trình thực tế và giao tiếp tiếng Anh lưu loát (IELTS 6.0+/TOEIC 650+).'
      }
    ]
  },
  {
    id: 'graphic_multimedia',
    majorId: 'tk_nt',
    title: 'Chuyên viên Thiết kế Đồ họa, Thương hiệu & Đa phương tiện (Graphic / UI / Motion)',
    shortTitle: 'Thiết kế Đồ họa & Multimedia',
    jdCount: 57,
    sources: { escoOnet: 2, topdev: 6, vietjobs: 49 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '10 – 22 triệu VNĐ',
    description: 'Sáng tạo bộ nhận diện thương hiệu, ấn phẩm truyền thông chiến dịch, thiết kế giao diện UI/UX trên Figma và sản xuất video/motion graphics.',
    requiredSkills: [
      { skillId: 'ESCO_des101', requiredLevel: 2.5, prevalence: 95, essential: true },
      { skillId: 'ESCO_des102', requiredLevel: 2.5, prevalence: 96, essential: true },
      { skillId: 'ESCO_ux01', requiredLevel: 2.1, prevalence: 74, essential: true },
      { skillId: 'ESCO_motion01', requiredLevel: 2.0, prevalence: 68, essential: true },
      { skillId: 'ESCO_mkt103', requiredLevel: 1.8, prevalence: 52, essential: false },
      { skillId: 'ONET_2A1B', requiredLevel: 2.0, prevalence: 70, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:TOPCV_815',
        source: 'TopCV',
        title: 'Graphic & Multimedia Designer (Branding / Social / Motion)',
        company: 'Creative Hub Agency Vietnam (Quận 1, TP.HCM)',
        level: 'Fresher',
        salary: '12 – 20 triệu',
        evidence: 'Thành thạo Illustrator, Photoshop, Figma; tư duy bố cục & màu sắc tốt để thiết kế Key Visual, Brand Identity và dựng Motion ngắn trên Premiere/After Effects.'
      }
    ]
  }
];

export const EXTRA_RESOURCES = [
  {
    id: 'RES_MKT01',
    skillId: 'ESCO_mkt101',
    title: 'Google Digital Marketing & E-Commerce Professional Certificate',
    type: 'Chứng chỉ quốc tế',
    provider: 'Google Career Certificates / Coursera',
    duration: '5 tuần',
    vluElective: '71MKTG40203 · Digital Marketing và Quảng cáo trực tuyến',
    url: 'https://grow.google/certificates/digital-marketing-ecommerce/',
    approvedBy: 'Hội đồng Chuyên môn Khoa QTKD & Marketing VLU'
  },
  {
    id: 'RES_ACC01',
    skillId: 'ESCO_acc101',
    title: 'Thực hành Lập Báo cáo Tài chính VAS/IFRS & Kế toán tổng hợp trên MISA',
    type: 'Khóa học nghiệp vụ',
    provider: 'ACCA Global / CLB Kế toán – Kiểm toán VLU',
    duration: '6 tuần',
    vluElective: '71ACCT30103 · Kế toán tài chính doanh nghiệp',
    url: 'https://www.accaglobal.com/',
    approvedBy: 'Hội đồng Chuyên môn Khoa Tài chính – Kế toán VLU'
  },
  {
    id: 'RES_FIN01',
    skillId: 'ESCO_fin201',
    title: 'Financial Modeling & Valuation Analyst (FMVA) Foundations',
    type: 'Tài liệu & Mô hình Excel',
    provider: 'Corporate Finance Institute (CFI)',
    duration: '4 tuần',
    vluElective: '71FINA40103 · Phân tích Tài chính Doanh nghiệp',
    url: 'https://corporatefinanceinstitute.com/',
    approvedBy: 'Hội đồng Chuyên môn Khoa Tài chính – Kế toán VLU'
  },
  {
    id: 'RES_TOUR01',
    skillId: 'ESCO_pr201',
    title: 'Chiến lược PR hiện đại, Quan hệ Báo chí & Tổ chức Sự kiện MICE',
    type: 'Dự án thực chiến',
    provider: 'Khoa QHCC – Truyền thông & Du lịch VLU',
    duration: '4 tuần',
    vluElective: '71PRCO40103 · Quan hệ Công chúng và Tổ chức Sự kiện',
    url: 'https://www.cipr.co.uk/',
    approvedBy: 'Hội đồng Chuyên môn Du lịch & Truyền thông VLU'
  },
  {
    id: 'RES_DES01',
    skillId: 'ESCO_des101',
    title: 'Brand Identity Systems, Typography & Visual Art Direction',
    type: 'Portfolio Workshop',
    provider: 'Adobe Learn / Khoa Thiết kế & Nghệ thuật VLU',
    duration: '5 tuần',
    vluElective: '71DESI30103 · Thiết kế Nhận diện Thương hiệu',
    url: 'https://helpx.adobe.com/illustrator/tutorials.html',
    approvedBy: 'Hội đồng Chuyên môn Khoa Thiết kế & Nghệ thuật VLU'
  },
  {
    id: 'RES_ENG01',
    skillId: 'ONET_eng01',
    title: 'Tiếng Anh Thương mại & Phỏng vấn Doanh nghiệp Đa quốc gia',
    type: 'Kỹ năng liên ngành',
    provider: 'Cambridge Business English / Trung tâm Ngoại ngữ VLU',
    duration: '6 tuần',
    vluElective: 'Tiếng Anh chuyên ngành nâng cao (Toàn trường)',
    url: 'https://www.cambridgeenglish.org/learning-english/',
    approvedBy: 'Hội đồng Đào tạo Đại học Văn Lang'
  }
];

export const EXTRA_DEMO_USERS = [
  {
    id: 'SV201',
    email: 'sv201.mkt@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Nguyễn Ngọc Trâm',
    mssv: '2373401150201',
    className: 'K29MKT01',
    majorId: 'qtkd_mkt',
    faculty: 'Khoa Quản trị Kinh doanh & Thương mại',
    major: 'Quản trị Kinh doanh & Digital Marketing',
    cohort: 'Khóa 29 (2023 – 2027)',
    profileTag: 'Marketing & Thương mại',
    status: 'active',
    targetRoleId: 'digital_marketing',
    transcriptHistory: [
      {
        id: 'TR_201_1',
        fileName: 'BangDiem_Mau_Marketing_SV201.pdf',
        uploadedAt: '10:30 22/11/2026',
        confirmed: true,
        method: 'PDF Verified',
        rows: [
          { code: '71MKTG30103', name: 'Marketing căn bản và Chiến lược thương hiệu', credits: 3, grade: 9.2 },
          { code: '71MKTG40203', name: 'Digital Marketing và Quảng cáo trực tuyến', credits: 3, grade: 9.5 },
          { code: '71MKTG30503', name: 'Nghiên cứu thị trường và Hành vi khách hàng', credits: 3, grade: 8.8 },
          { code: '71BUSI30403', name: 'Quản trị bán hàng, Đàm phán và CRM', credits: 3, grade: 8.4 }
        ]
      }
    ]
  },
  {
    id: 'SV301',
    email: 'sv301.tckt@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Đặng Minh Khôi',
    mssv: '2373403010301',
    className: 'K29TCKT02',
    majorId: 'tc_kt',
    faculty: 'Khoa Tài chính – Ngân hàng & Kế toán',
    major: 'Tài chính – Ngân hàng & Kế toán – Kiểm toán',
    cohort: 'Khóa 29 (2023 – 2027)',
    profileTag: 'Tài chính & Kế toán',
    status: 'active',
    targetRoleId: 'fin_accountant',
    transcriptHistory: [
      {
        id: 'TR_301_1',
        fileName: 'BangDiem_Mau_TaiChinhKeToan_SV301.pdf',
        uploadedAt: '15:15 22/11/2026',
        confirmed: true,
        method: 'PDF Verified',
        rows: [
          { code: '71ACCT30103', name: 'Kế toán tài chính doanh nghiệp 1 & 2', credits: 3, grade: 9.4 },
          { code: '71ACCT40303', name: 'Thuế và Kế toán thuế thực hành', credits: 3, grade: 9.0 },
          { code: '71FINA40103', name: 'Phân tích Tài chính Doanh nghiệp và Đầu tư', credits: 3, grade: 8.9 }
        ]
      }
    ]
  }
];

export const INITIAL_FEEDBACKS = [
  {
    id: 'FB01',
    studentId: 'SV101',
    target: 'Gợi ý nghề: Lập trình viên Web',
    rating: 5,
    comment: 'Truy vết trực tiếp tới môn Lập trình ứng dụng Web (9.5 điểm) và CLO3 rất rõ ràng, giúp em biết ngay cần bổ sung CI/CD và Cloud.',
    createdAt: '19/11/2026 14:20',
    status: 'reviewed'
  },
  {
    id: 'FB02',
    studentId: 'SV103',
    target: 'Chatbot RAG tư vấn nghề IT BA',
    rating: 5,
    comment: 'Chatbot trích dẫn đúng mã CLO môn Kỹ thuật lấy yêu cầu và BPMN, số % phù hợp khớp hoàn toàn với bảng điểm.',
    createdAt: '20/11/2026 09:45',
    status: 'reviewed'
  },
  {
    id: 'FB03',
    studentId: 'SV102',
    target: 'Lộ trình học Data Analyst',
    rating: 4,
    comment: 'Đề xuất chứng chỉ Microsoft PL-300 và môn Kho dữ liệu rất sát thực tế tuyển dụng.',
    createdAt: '21/11/2026 16:10',
    status: 'new'
  }
];
