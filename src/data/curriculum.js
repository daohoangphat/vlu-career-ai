// 12 Đề cương học phần thật ngành Hệ thống thông tin - Khoa CNTT - Trường Đại học Văn Lang
// Tổng cộng: 60 Chuẩn đầu ra học phần (CLO) với thang đo nhận thức Bloom & bộ ánh xạ CLO -> Kỹ năng chuẩn (ESCO / IS2020 / O*NET)

export const BLOOM_WEIGHTS = {
  'Nhớ': 0.65,
  'Hiểu': 0.78,
  'Vận dụng': 0.90,
  'Phân tích': 0.98,
  'Đánh giá': 1.04,
  'Sáng tạo': 1.10
};

export const COURSES = [
  {
    code: '71ITSE30503',
    name: 'Lập trình ứng dụng Web',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITSE30503.CLO1', bloom: 'Hiểu', text: 'Trình bày kiến trúc Client-Server, giao thức HTTP và cấu trúc ứng dụng Web hiện đại.' },
      { id: '71ITSE30503.CLO2', bloom: 'Vận dụng', text: 'Xây dựng giao diện Web tương tác chuẩn HTML5, CSS3, JavaScript và thiết kế đáp ứng đa thiết bị.' },
      { id: '71ITSE30503.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo ngôn ngữ lập trình PHP và kết nối Cơ sở dữ liệu MySQL để phát triển Website động.' },
      { id: '71ITSE30503.CLO4', bloom: 'Phân tích', text: 'Thiết kế xác thực phiên làm việc, phân quyền người dùng và phòng chống các lỗ hổng bảo mật Web phổ biến (SQL Injection, XSS).' },
      { id: '71ITSE30503.CLO5', bloom: 'Sáng tạo', text: 'Làm việc nhóm phát triển và triển khai hoàn chỉnh một ứng dụng Web thực tế có quản lý mã nguồn bằng Git.' }
    ]
  },
  {
    code: '71ITDS30103',
    name: 'Các nền tảng phát triển phần mềm',
    credits: 3,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITDS30103.CLO1', bloom: 'Hiểu', text: 'Giải thích kiến trúc nền tảng .NET/JVM và vòng đời xây dựng phần mềm doanh nghiệp.' },
      { id: '71ITDS30103.CLO2', bloom: 'Vận dụng', text: 'Áp dụng lập trình hướng đối tượng (OOP), Design Patterns và nguyên lý SOLID với C# / .NET.' },
      { id: '71ITDS30103.CLO3', bloom: 'Vận dụng', text: 'Xây dựng và tiêu thụ các dịch vụ RESTful API trao đổi dữ liệu định dạng JSON.' },
      { id: '71ITDS30103.CLO4', bloom: 'Phân tích', text: 'Thực hiện kiểm thử đơn vị (Unit Test), gỡ lỗi và kiểm soát chất lượng mã nguồn trên Git.' },
      { id: '71ITDS30103.CLO5', bloom: 'Vận dụng', text: 'Vận dụng quy trình phát triển phần mềm Agile/Scrum khi cộng tác xây dựng ứng dụng theo nhóm.' }
    ]
  },
  {
    code: '71ITIS30103',
    name: 'Cơ sở dữ liệu',
    credits: 3,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITIS30103.CLO1', bloom: 'Hiểu', text: 'Trình bày các khái niệm cốt lõi của hệ cơ sở dữ liệu quan hệ, đại số quan hệ và ràng buộc toàn vẹn.' },
      { id: '71ITIS30103.CLO2', bloom: 'Phân tích', text: 'Phân tích bài toán thực tế để thiết kế mô hình thực thể – mối kết hợp (ERD) và chuyển đổi sang mô hình quan hệ.' },
      { id: '71ITIS30103.CLO3', bloom: 'Phân tích', text: 'Chuẩn hóa lược đồ cơ sở dữ liệu đến dạng chuẩn 3NF/BCNF nhằm loại bỏ dư thừa và dị thường dữ liệu.' },
      { id: '71ITIS30103.CLO4', bloom: 'Vận dụng', text: 'Viết thành thạo các câu lệnh SQL (DDL, DML, Join, Subquery, Group By) truy vấn dữ liệu từ nhiều bảng.' },
      { id: '71ITIS30103.CLO5', bloom: 'Đánh giá', text: 'Kiểm chứng tính toàn vẹn dữ liệu và trình bày báo cáo thiết kế CSDL cho một hệ thống quản lý thực tế.' }
    ]
  },
  {
    code: '71ITIS30203',
    name: 'Hệ quản trị cơ sở dữ liệu',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITIS30203.CLO1', bloom: 'Hiểu', text: 'Giải thích kiến trúc lưu trữ, cơ chế giao dịch (ACID) và quản lý đồng thời trong hệ quản trị CSDL SQL Server.' },
      { id: '71ITIS30203.CLO2', bloom: 'Vận dụng', text: 'Lập trình Stored Procedure, Function, View và Trigger để thực thi nghiệp vụ dữ liệu phía máy chủ.' },
      { id: '71ITIS30203.CLO3', bloom: 'Phân tích', text: 'Phân tích kế hoạch thực thi và sử dụng chỉ mục (Index) để tối ưu hiệu năng truy vấn SQL.' },
      { id: '71ITIS30203.CLO4', bloom: 'Vận dụng', text: 'Thiết lập chính sách phân quyền truy cập, sao lưu (Backup) và phục hồi (Restore) đảm bảo an toàn dữ liệu.' },
      { id: '71ITIS30203.CLO5', bloom: 'Đánh giá', text: 'Đánh giá rủi ro khóa chết (Deadlock) và đề xuất phương án quản trị CSDL doanh nghiệp.' }
    ]
  },
  {
    code: '71ISBC30103',
    name: 'Nhập môn hệ thống thông tin',
    credits: 3,
    semester: 'HK2',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ISBC30103.CLO1', bloom: 'Nhớ', text: 'Trình bày các thành phần của hệ thống thông tin và cách thức mà các thành phần làm việc với nhau để tạo thành hệ thống thông tin.' },
      { id: '71ISBC30103.CLO2', bloom: 'Hiểu', text: 'Phân loại các hệ thống thông tin doanh nghiệp (TPS, MIS, DSS, ERP, CRM) và vai trò chiến lược trong tổ chức.' },
      { id: '71ISBC30103.CLO3', bloom: 'Hiểu', text: 'Giải thích vai trò của hạ tầng điện toán đám mây, dữ liệu lớn và chuyển đổi số trong doanh nghiệp hiện đại.' },
      { id: '71ISBC30103.CLO4', bloom: 'Vận dụng', text: 'Nhận diện các nguy cơ an toàn thông tin và biện pháp kiểm soát rủi ro trong vận hành hệ thống.' },
      { id: '71ISBC30103.CLO5', bloom: 'Vận dụng', text: 'Thuyết trình phân tích tình huống ứng dụng hệ thống thông tin tại một doanh nghiệp thực tế theo nhóm.' }
    ]
  },
  {
    code: '71ITSE41103',
    name: 'Kỹ thuật lấy yêu cầu',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITSE41103.CLO1', bloom: 'Hiểu', text: 'Phân biệt yêu cầu nghiệp vụ, yêu cầu người dùng, yêu cầu chức năng và yêu cầu phi chức năng trong dự án phần mềm.' },
      { id: '71ITSE41103.CLO2', bloom: 'Vận dụng', text: 'Áp dụng các kỹ thuật khơi gợi yêu cầu (phỏng vấn, khảo sát, workshop, quan sát) với các bên liên quan.' },
      { id: '71ITSE41103.CLO3', bloom: 'Phân tích', text: 'Soạn thảo tài liệu đặc tả yêu cầu phần mềm chuẩn (SRS/BRD), User Stories và tiêu chí chấp nhận (Acceptance Criteria).' },
      { id: '71ITSE41103.CLO4', bloom: 'Vận dụng', text: 'Thiết kế bản mẫu giao diện (Wireframe/Prototype trên Figma) nhằm xác nhận yêu cầu trực quan với khách hàng.' },
      { id: '71ITSE41103.CLO5', bloom: 'Đánh giá', text: 'Thẩm định, quản lý thay đổi yêu cầu và giải quyết xung đột ưu tiên sản phẩm cùng nhóm dự án.' }
    ]
  },
  {
    code: '71ISDT40203',
    name: 'Quản lý quy trình nghiệp vụ',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40203.CLO1', bloom: 'Hiểu', text: 'Giải thích vòng đời quản trị quy trình nghiệp vụ (BPM) và mối liên hệ với chiến lược chuyển đổi số.' },
      { id: '71ISDT40203.CLO2', bloom: 'Vận dụng', text: 'Mô hình hóa quy trình nghiệp vụ thực tế (As-Is) chuẩn xác bằng ký pháp quốc tế BPMN 2.0.' },
      { id: '71ISDT40203.CLO3', bloom: 'Phân tích', text: 'Phân tích điểm nghẽn, thời gian chu kỳ và rủi ro vận hành trong quy trình doanh nghiệp.' },
      { id: '71ISDT40203.CLO4', bloom: 'Sáng tạo', text: 'Tái thiết kế quy trình mục tiêu (To-Be) gắn với tự động hóa luồng công việc và đo lường KPI.' },
      { id: '71ISDT40203.CLO5', bloom: 'Đánh giá', text: 'Trình bày đề xuất cải tiến quy trình trước hội đồng phản biện bằng lập luận định lượng thuyết phục.' }
    ]
  },
  {
    code: '71ISDT40703',
    name: 'Phân tích dữ liệu',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40703.CLO1', bloom: 'Vận dụng', text: 'Thực hiện thu thập, làm sạch, xử lý giá trị thiếu và tiền xử lý tập dữ liệu thực tế bằng Python (Pandas/NumPy).' },
      { id: '71ISDT40703.CLO2', bloom: 'Phân tích', text: 'Tiến hành phân tích dữ liệu khám phá (EDA), tính toán thống kê mô tả và kiểm định giả thuyết.' },
      { id: '71ISDT40703.CLO3', bloom: 'Vận dụng', text: 'Xây dựng mô hình trực quan hóa dữ liệu và Dashboard kinh doanh thông minh trên Power BI / Tableau.' },
      { id: '71ISDT40703.CLO4', bloom: 'Phân tích', text: 'Ứng dụng các thuật toán khai phá dữ liệu cơ bản (hồi quy, phân cụm, phân loại) để dự báo xu hướng kinh doanh.' },
      { id: '71ISDT40703.CLO5', bloom: 'Đánh giá', text: 'Diễn giải kết quả phân tích dữ liệu thành khuyến nghị hành động (Data Storytelling) cho lãnh đạo.' }
    ]
  },
  {
    code: '71ITMA10104',
    name: 'Toán cao cấp và ứng dụng',
    credits: 4,
    semester: 'HK1',
    group: 'Đại cương',
    clos: [
      { id: '71ITMA10104.CLO1', bloom: 'Hiểu', text: 'Nắm vững khái niệm giới hạn, đạo hàm, vi phân và tích phân hàm một biến và nhiều biến.' },
      { id: '71ITMA10104.CLO2', bloom: 'Vận dụng', text: 'Giải quyết các bài toán cực trị, tối ưu hóa có ràng buộc ứng dụng trong kỹ thuật và kinh tế.' },
      { id: '71ITMA10104.CLO3', bloom: 'Vận dụng', text: 'Vận dụng xác suất cơ bản và phân phối thống kê để mô hình hóa các biến ngẫu nhiên.' },
      { id: '71ITMA10104.CLO4', bloom: 'Phân tích', text: 'Mô hình hóa bài toán thực tế thành biểu thức toán học và kiểm chứng tính hợp lý của nghiệm.' },
      { id: '71ITMA10104.CLO5', bloom: 'Vận dụng', text: 'Sử dụng tư duy logic suy diễn chính xác trong trình bày lời giải toán ứng dụng CNTT.' }
    ]
  },
  {
    code: '71MATL10053',
    name: 'Đại số tuyến tính và ứng dụng',
    credits: 3,
    semester: 'HK1',
    group: 'Đại cương',
    clos: [
      { id: '71MATL10053.CLO1', bloom: 'Vận dụng', text: 'Thực hiện thành thạo các phép toán ma trận, định thức và giải hệ phương trình tuyến tính.' },
      { id: '71MATL10053.CLO2', bloom: 'Hiểu', text: 'Hiểu không gian vector, cơ sở trực chuẩn, tích vô hướng và ứng dụng đo độ tương đồng trong AI.' },
      { id: '71MATL10053.CLO3', bloom: 'Phân tích', text: 'Tính toán trị riêng, vector riêng và phân rã ma trận ứng dụng trong giảm chiều dữ liệu (PCA).' },
      { id: '71MATL10053.CLO4', bloom: 'Vận dụng', text: 'Chuyển đổi bài toán xử lý dữ liệu đa chiều sang mô hình ma trận tính toán bằng máy tính.' },
      { id: '71MATL10053.CLO5', bloom: 'Vận dụng', text: 'Rèn luyện tư duy phản biện và khả năng tự học tài liệu toán tin học bằng tiếng Anh.' }
    ]
  },
  {
    code: '71ITSE30803',
    name: 'Phân tích và thiết kế hệ thống thông tin',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITSE30803.CLO1', bloom: 'Phân tích', text: 'Khảo sát nghiệp vụ và vẽ sơ đồ luồng dữ liệu (DFD) từ mức ngữ cảnh đến mức chi tiết.' },
      { id: '71ITSE30803.CLO2', bloom: 'Vận dụng', text: 'Xây dựng bộ sơ đồ UML chuẩn (Use Case, Activity, Sequence, Class Diagram) đặc tả hành vi và cấu trúc hệ thống.' },
      { id: '71ITSE30803.CLO3', bloom: 'Phân tích', text: 'Thiết kế kiến trúc phân tầng, giao diện người dùng và ánh xạ lớp đối tượng xuống lược đồ CSDL.' },
      { id: '71ITSE30803.CLO4', bloom: 'Đánh giá', text: 'Đánh giá tính nhất quán giữa yêu cầu người dùng, kịch bản kiểm thử và thiết kế hệ thống.' },
      { id: '71ITSE30803.CLO5', bloom: 'Vận dụng', text: 'Phối hợp nhóm xây dựng hồ sơ phân tích thiết kế hoàn chỉnh cho một bài toán hệ thống thông tin.' }
    ]
  },
  {
    code: '71ISDT40903',
    name: 'Hệ thống thông tin quản lý và ERP',
    credits: 3,
    semester: 'HK6',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40903.CLO1', bloom: 'Hiểu', text: 'Giải thích kiến trúc phân hệ cốt lõi của hệ thống ERP (Bán hàng, Mua hàng, Kho, Kế toán, Nhân sự).' },
      { id: '71ISDT40903.CLO2', bloom: 'Vận dụng', text: 'Cấu hình và vận hành quy trình nghiệp vụ liên phòng ban trên nền tảng ERP thực tế (Odoo/SAP).' },
      { id: '71ISDT40903.CLO3', bloom: 'Phân tích', text: 'Phân tích dữ liệu vận hành từ hệ thống MIS/ERP để xây dựng báo cáo Kinh doanh thông minh (BI).' },
      { id: '71ISDT40903.CLO4', bloom: 'Đánh giá', text: 'Đánh giá mức độ phù hợp (Fit-Gap) giữa quy trình doanh nghiệp và giải pháp ERP khi triển khai chuyển đổi số.' },
      { id: '71ISDT40903.CLO5', bloom: 'Vận dụng', text: 'Trình bày phương án triển khai ERP, quản lý thay đổi và đào tạo người dùng cuối.' }
    ]
  }
];

// Ánh xạ CLO -> Kỹ năng chuẩn (kết quả đề xuất từ e5 + Gemini, một phần đã được chuyên gia duyệt, một phần đang chờ duyệt)
// Chuyên gia có thể duyệt/sửa/từ chối ngay trên giao diện và kết quả lập tức cập nhật vào hồ sơ sinh viên!
export const INITIAL_CLO_MAPPINGS = [
  // 71ITSE30503 - Lập trình ứng dụng Web
  { id: 'M001', cloId: '71ITSE30503.CLO1', skillId: 'ESCO_92f1a104', level: 2, confidence: 0.85, model: 'e5+gemini-flash', status: 'approved', reason: 'CLO trình bày kiến trúc Client-Server và cấu trúc Web hiện đại — nền tảng phát triển Web Full-stack.' },
  { id: 'M002', cloId: '71ITSE30503.CLO2', skillId: 'ESCO_71c8b210', level: 3, confidence: 0.91, model: 'e5+gemini-flash', status: 'approved', reason: 'Xây dựng trực tiếp giao diện HTML5, CSS3, JavaScript và responsive tương ứng kỹ năng Front-end.' },
  { id: 'M003', cloId: '71ITSE30503.CLO3', skillId: 'ESCO_4350c38d', level: 3, confidence: 0.93, model: 'e5+gemini-flash', status: 'approved', reason: 'Sử dụng thành thạo PHP kết nối MySQL xây dựng Website động — khớp trực tiếp kỹ năng ESCO Lập trình PHP & Web Backend.' },
  { id: 'M004', cloId: '71ITSE30503.CLO3', skillId: 'ESCO_92f1a104', level: 3, confidence: 0.86, model: 'e5+gemini-flash', status: 'approved', reason: 'Kết nối xử lý Backend với CSDL tạo hoàn chỉnh chức năng ứng dụng Web Full-stack.' },
  { id: 'M005', cloId: '71ITSE30503.CLO4', skillId: 'IS2020_SEC01', level: 2, confidence: 0.88, model: 'e5+gemini-flash', status: 'approved', reason: 'Phòng chống SQL Injection, XSS và thiết lập xác thực/phân quyền Web.' },
  { id: 'M006', cloId: '71ITSE30503.CLO5', skillId: 'ESCO_git001', level: 2, confidence: 0.84, model: 'e5+gemini-flash', status: 'approved', reason: 'Thực hành quản lý mã nguồn nhóm bằng Git trong dự án Web thực tế.' },
  { id: 'M007', cloId: '71ITSE30503.CLO5', skillId: 'ONET_2B2C', level: 2, confidence: 0.81, model: 'e5+gemini-flash', status: 'pending', reason: 'Phối hợp làm việc nhóm phát triển và triển khai sản phẩm Web hoàn chỉnh.' },

  // 71ITDS30103 - Các nền tảng phát triển phần mềm
  { id: 'M008', cloId: '71ITDS30103.CLO1', skillId: 'ESCO_66d2e119', level: 2, confidence: 0.86, model: 'e5+gemini-flash', status: 'approved', reason: 'Hiểu kiến trúc .NET/JVM làm nền tảng lập trình ứng dụng doanh nghiệp.' },
  { id: 'M009', cloId: '71ITDS30103.CLO2', skillId: 'ESCO_24a9d801', level: 3, confidence: 0.92, model: 'e5+gemini-flash', status: 'approved', reason: 'Vận dụng OOP, Design Patterns và SOLID vào kiến trúc phần mềm.' },
  { id: 'M010', cloId: '71ITDS30103.CLO2', skillId: 'ESCO_66d2e119', level: 3, confidence: 0.89, model: 'e5+gemini-flash', status: 'approved', reason: 'Thực hành trực tiếp phát triển ứng dụng trên ngôn ngữ C# / .NET.' },
  { id: 'M011', cloId: '71ITDS30103.CLO3', skillId: 'ESCO_api02', level: 3, confidence: 0.90, model: 'e5+gemini-flash', status: 'approved', reason: 'Xây dựng và tích hợp dịch vụ RESTful API trao đổi dữ liệu JSON.' },
  { id: 'M012', cloId: '71ITDS30103.CLO4', skillId: 'ESCO_qa001', level: 2, confidence: 0.79, model: 'e5+gemini-flash', status: 'pending', reason: 'Thực hành Unit Test và gỡ lỗi kiểm soát chất lượng phần mềm.' },
  { id: 'M013', cloId: '71ITDS30103.CLO4', skillId: 'ESCO_git001', level: 2, confidence: 0.83, model: 'e5+gemini-flash', status: 'approved', reason: 'Kiểm soát phiên bản mã nguồn trên Git.' },
  { id: 'M014', cloId: '71ITDS30103.CLO5', skillId: 'IS2020_DEV01', level: 2, confidence: 0.87, model: 'e5+gemini-flash', status: 'approved', reason: 'Áp dụng quy trình Agile/Scrum trong thực hành phát triển phần mềm.' },

  // 71ITIS30103 - Cơ sở dữ liệu
  { id: 'M015', cloId: '71ITIS30103.CLO1', skillId: 'ESCO_db101', level: 2, confidence: 0.88, model: 'e5+gemini-flash', status: 'approved', reason: 'Nắm vững nền tảng mô hình quan hệ và toàn vẹn dữ liệu.' },
  { id: 'M016', cloId: '71ITIS30103.CLO2', skillId: 'ESCO_db101', level: 3, confidence: 0.93, model: 'e5+gemini-flash', status: 'approved', reason: 'Thiết kế mô hình ERD và chuyển đổi sang lược đồ CSDL quan hệ.' },
  { id: 'M017', cloId: '71ITIS30103.CLO3', skillId: 'ESCO_db101', level: 3, confidence: 0.90, model: 'e5+gemini-flash', status: 'approved', reason: 'Chuẩn hóa lược đồ CSDL 3NF/BCNF loại bỏ dị thường dữ liệu.' },
  { id: 'M018', cloId: '71ITIS30103.CLO4', skillId: 'ESCO_sql202', level: 3, confidence: 0.94, model: 'e5+gemini-flash', status: 'approved', reason: 'Viết thành thạo truy vấn SQL nhiều bảng (Join, Subquery, Group By).' },
  { id: 'M019', cloId: '71ITIS30103.CLO5', skillId: 'ONET_2A1B', level: 2, confidence: 0.76, model: 'e5+gemini-flash', status: 'pending', reason: 'Trình bày báo cáo thiết kế CSDL cho bài toán quản lý thực tế.' },

  // 71ITIS30203 - Hệ quản trị cơ sở dữ liệu
  { id: 'M020', cloId: '71ITIS30203.CLO1', skillId: 'ESCO_sql202', level: 2, confidence: 0.86, model: 'e5+gemini-flash', status: 'approved', reason: 'Hiểu cơ chế ACID và kiến trúc hệ quản trị SQL Server.' },
  { id: 'M021', cloId: '71ITIS30203.CLO2', skillId: 'ESCO_sql202', level: 3, confidence: 0.92, model: 'e5+gemini-flash', status: 'approved', reason: 'Lập trình Stored Procedure, Function và Trigger xử lý nghiệp vụ trên DBMS.' },
  { id: 'M022', cloId: '71ITIS30203.CLO3', skillId: 'ESCO_sql202', level: 3, confidence: 0.89, model: 'e5+gemini-flash', status: 'approved', reason: 'Tối ưu truy vấn SQL bằng Index và phân tích Execution Plan.' },
  { id: 'M023', cloId: '71ITIS30203.CLO4', skillId: 'IS2020_DM02', level: 3, confidence: 0.88, model: 'e5+gemini-flash', status: 'approved', reason: 'Thiết lập phân quyền truy cập, sao lưu và phục hồi bảo mật dữ liệu.' },
  { id: 'M024', cloId: '71ITIS30203.CLO5', skillId: 'ONET_2B1A', level: 2, confidence: 0.75, model: 'e5+gemini-flash', status: 'pending', reason: 'Đánh giá rủi ro khóa chết và đề xuất giải pháp quản trị CSDL.' },

  // 71ISBC30103 - Nhập môn hệ thống thông tin
  { id: 'M025', cloId: '71ISBC30103.CLO1', skillId: 'IS2020_FND01', level: 2, confidence: 0.82, model: 'e5+gemini-flash', status: 'pending', reason: 'Sinh viên trình bày và nhận diện được các thành phần cấu trúc của hệ thống thông tin.' },
  { id: 'M026', cloId: '71ISBC30103.CLO2', skillId: 'IS2020_ERP03', level: 2, confidence: 0.81, model: 'e5+gemini-flash', status: 'approved', reason: 'Phân loại các hệ thống thông tin doanh nghiệp MIS, DSS, ERP, CRM.' },
  { id: 'M027', cloId: '71ISBC30103.CLO3', skillId: 'ESCO_cld01', level: 2, confidence: 0.83, model: 'e5+gemini-flash', status: 'approved', reason: 'Giải thích vai trò điện toán đám mây trong chuyển đổi số doanh nghiệp.' },
  { id: 'M028', cloId: '71ISBC30103.CLO4', skillId: 'IS2020_SEC01', level: 2, confidence: 0.84, model: 'e5+gemini-flash', status: 'approved', reason: 'Nhận diện nguy cơ an toàn thông tin và kiểm soát rủi ro hệ thống.' },
  { id: 'M029', cloId: '71ISBC30103.CLO5', skillId: 'ONET_2A1B', level: 2, confidence: 0.80, model: 'e5+gemini-flash', status: 'approved', reason: 'Thuyết trình phân tích tình huống ứng dụng HTTT theo nhóm.' },

  // 71ITSE41103 - Kỹ thuật lấy yêu cầu
  { id: 'M030', cloId: '71ITSE41103.CLO1', skillId: 'IS2020_BA01', level: 2, confidence: 0.89, model: 'e5+gemini-flash', status: 'approved', reason: 'Phân biệt chính xác các loại yêu cầu nghiệp vụ, chức năng và phi chức năng.' },
  { id: 'M031', cloId: '71ITSE41103.CLO2', skillId: 'IS2020_BA01', level: 3, confidence: 0.91, model: 'e5+gemini-flash', status: 'approved', reason: 'Áp dụng kỹ thuật phỏng vấn, workshop khơi gợi yêu cầu từ các bên liên quan.' },
  { id: 'M032', cloId: '71ITSE41103.CLO2', skillId: 'ONET_2A1B', level: 3, confidence: 0.86, model: 'e5+gemini-flash', status: 'approved', reason: 'Giao tiếp trực tiếp, phỏng vấn và tổng hợp thông tin với khách hàng/stakeholders.' },
  { id: 'M033', cloId: '71ITSE41103.CLO3', skillId: 'IS2020_BA01', level: 3, confidence: 0.95, model: 'e5+gemini-flash', status: 'approved', reason: 'Soạn thảo tài liệu SRS/BRD, User Stories và Acceptance Criteria.' },
  { id: 'M034', cloId: '71ITSE41103.CLO4', skillId: 'ESCO_ux01', level: 3, confidence: 0.90, model: 'e5+gemini-flash', status: 'approved', reason: 'Thiết kế Wireframe và Prototype trực quan trên Figma.' },
  { id: 'M035', cloId: '71ITSE41103.CLO5', skillId: 'IS2020_PM04', level: 3, confidence: 0.85, model: 'e5+gemini-flash', status: 'approved', reason: 'Thẩm định và quản lý độ ưu tiên sản phẩm cùng các bên liên quan.' },

  // 71ISDT40203 - Quản lý quy trình nghiệp vụ
  { id: 'M036', cloId: '71ISDT40203.CLO1', skillId: 'ESCO_bpm01', level: 2, confidence: 0.87, model: 'e5+gemini-flash', status: 'approved', reason: 'Hiểu vòng đời quản trị quy trình nghiệp vụ (BPM).' },
  { id: 'M037', cloId: '71ISDT40203.CLO2', skillId: 'ESCO_bpm01', level: 3, confidence: 0.95, model: 'e5+gemini-flash', status: 'approved', reason: 'Mô hình hóa trực tiếp quy trình nghiệp vụ chuẩn quốc tế BPMN 2.0.' },
  { id: 'M038', cloId: '71ISDT40203.CLO3', skillId: 'ONET_2B1A', level: 3, confidence: 0.84, model: 'e5+gemini-flash', status: 'approved', reason: 'Phân tích điểm nghẽn và nguyên nhân gốc rễ trong quy trình vận hành.' },
  { id: 'M039', cloId: '71ISDT40203.CLO4', skillId: 'ESCO_bpm01', level: 3, confidence: 0.91, model: 'e5+gemini-flash', status: 'approved', reason: 'Tái thiết kế quy trình To-Be và đo lường hiệu suất KPI.' },
  { id: 'M040', cloId: '71ISDT40203.CLO5', skillId: 'ONET_2A1B', level: 3, confidence: 0.83, model: 'e5+gemini-flash', status: 'pending', reason: 'Thuyết trình bảo vệ phương án cải tiến quy trình trước hội đồng.' },

  // 71ISDT40703 - Phân tích dữ liệu
  { id: 'M041', cloId: '71ISDT40703.CLO1', skillId: 'ESCO_58e0c442', level: 3, confidence: 0.92, model: 'e5+gemini-flash', status: 'approved', reason: 'Sử dụng Python (Pandas/NumPy) để thu thập và làm sạch tập dữ liệu thực tế.' },
  { id: 'M042', cloId: '71ISDT40703.CLO2', skillId: 'ESCO_stat02', level: 3, confidence: 0.90, model: 'e5+gemini-flash', status: 'approved', reason: 'Phân tích EDA, thống kê mô tả và kiểm định giả thuyết trên dữ liệu.' },
  { id: 'M043', cloId: '71ISDT40703.CLO3', skillId: 'ESCO_da303', level: 3, confidence: 0.94, model: 'e5+gemini-flash', status: 'approved', reason: 'Xây dựng Dashboard trực quan hóa dữ liệu trên Power BI / Tableau.' },
  { id: 'M044', cloId: '71ISDT40703.CLO4', skillId: 'ESCO_dm606', level: 2, confidence: 0.86, model: 'e5+gemini-flash', status: 'approved', reason: 'Ứng dụng hồi quy, phân cụm và phân loại khai phá dữ liệu.' },
  { id: 'M045', cloId: '71ISDT40703.CLO5', skillId: 'ESCO_bi404', level: 2, confidence: 0.82, model: 'e5+gemini-flash', status: 'pending', reason: 'Diễn giải insight dữ liệu thành khuyến nghị kinh doanh thông minh.' },

  // 71ITMA10104 - Toán cao cấp và ứng dụng
  { id: 'M046', cloId: '71ITMA10104.CLO1', skillId: 'ESCO_mth01', level: 2, confidence: 0.89, model: 'e5+gemini-flash', status: 'approved', reason: 'Kiến thức nền tảng giải tích hàm một biến và nhiều biến.' },
  { id: 'M047', cloId: '71ITMA10104.CLO2', skillId: 'ESCO_mth01', level: 3, confidence: 0.87, model: 'e5+gemini-flash', status: 'approved', reason: 'Giải bài toán tối ưu hóa ứng dụng trong kỹ thuật và kinh tế.' },
  { id: 'M048', cloId: '71ITMA10104.CLO3', skillId: 'ESCO_stat02', level: 2, confidence: 0.84, model: 'e5+gemini-flash', status: 'approved', reason: 'Ứng dụng xác suất và phân phối thống kê mô hình hóa biến ngẫu nhiên.' },
  { id: 'M049', cloId: '71ITMA10104.CLO4', skillId: 'IS2020_ALG01', level: 2, confidence: 0.77, model: 'e5+gemini-flash', status: 'pending', reason: 'Chuyển đổi bài toán thực tế thành mô hình toán học tính toán.' },
  { id: 'M050', cloId: '71ITMA10104.CLO5', skillId: 'ONET_2B1A', level: 2, confidence: 0.78, model: 'e5+gemini-flash', status: 'approved', reason: 'Tư duy logic suy diễn chặt chẽ trong giải quyết vấn đề.' },

  // 71MATL10053 - Đại số tuyến tính và ứng dụng
  { id: 'M051', cloId: '71MATL10053.CLO1', skillId: 'ESCO_mth01', level: 2, confidence: 0.88, model: 'e5+gemini-flash', status: 'approved', reason: 'Thành thạo phép toán ma trận và hệ phương trình tuyến tính.' },
  { id: 'M052', cloId: '71MATL10053.CLO2', skillId: 'ESCO_mth01', level: 3, confidence: 0.85, model: 'e5+gemini-flash', status: 'approved', reason: 'Hiểu không gian vector và tích vô hướng ứng dụng trong học máy/AI.' },
  { id: 'M053', cloId: '71MATL10053.CLO3', skillId: 'ESCO_dm606', level: 2, confidence: 0.74, model: 'e5+gemini-flash', status: 'pending', reason: 'Ứng dụng phân rã ma trận và giảm chiều dữ liệu PCA.' },
  { id: 'M054', cloId: '71MATL10053.CLO4', skillId: 'IS2020_ALG01', level: 2, confidence: 0.80, model: 'e5+gemini-flash', status: 'approved', reason: 'Mô hình hóa tính toán dữ liệu đa chiều bằng ma trận.' },
  { id: 'M055', cloId: '71MATL10053.CLO5', skillId: 'ONET_2C3D', level: 2, confidence: 0.81, model: 'e5+gemini-flash', status: 'approved', reason: 'Tự học và đọc hiểu tài liệu chuyên ngành bằng tiếng Anh.' },

  // 71ITSE30803 - Phân tích và thiết kế HTTT
  { id: 'M056', cloId: '71ITSE30803.CLO1', skillId: 'IS2020_SA02', level: 3, confidence: 0.93, model: 'e5+gemini-flash', status: 'approved', reason: 'Xây dựng sơ đồ luồng dữ liệu DFD nhiều mức mô tả hệ thống.' },
  { id: 'M057', cloId: '71ITSE30803.CLO2', skillId: 'IS2020_SA02', level: 3, confidence: 0.95, model: 'e5+gemini-flash', status: 'approved', reason: 'Thiết kế bộ sơ đồ UML chuẩn (Use Case, Sequence, Activity, Class).' },
  { id: 'M058', cloId: '71ITSE30803.CLO3', skillId: 'IS2020_FND01', level: 3, confidence: 0.87, model: 'e5+gemini-flash', status: 'approved', reason: 'Thiết kế kiến trúc phân tầng và ánh xạ đối tượng xuống CSDL.' },
  { id: 'M059', cloId: '71ITSE30803.CLO4', skillId: 'ESCO_qa001', level: 2, confidence: 0.73, model: 'e5+gemini-flash', status: 'pending', reason: 'Đối chiếu tính nhất quán giữa yêu cầu người dùng và kịch bản kiểm thử.' },
  { id: 'M060', cloId: '71ITSE30803.CLO5', skillId: 'ONET_2B2C', level: 3, confidence: 0.85, model: 'e5+gemini-flash', status: 'approved', reason: 'Phối hợp nhóm hoàn thành hồ sơ phân tích thiết kế hệ thống.' },

  // 71ISDT40903 - Hệ thống thông tin quản lý và ERP
  { id: 'M061', cloId: '71ISDT40903.CLO1', skillId: 'IS2020_ERP03', level: 3, confidence: 0.94, model: 'e5+gemini-flash', status: 'approved', reason: 'Hiểu sâu kiến trúc các phân hệ cốt lõi của hệ thống ERP.' },
  { id: 'M062', cloId: '71ISDT40903.CLO2', skillId: 'IS2020_ERP03', level: 3, confidence: 0.91, model: 'e5+gemini-flash', status: 'approved', reason: 'Thực hành cấu hình quy trình doanh nghiệp trên Odoo/SAP.' },
  { id: 'M063', cloId: '71ISDT40903.CLO3', skillId: 'ESCO_bi404', level: 3, confidence: 0.89, model: 'e5+gemini-flash', status: 'approved', reason: 'Xây dựng báo cáo quản trị Kinh doanh thông minh (BI) từ dữ liệu ERP.' },
  { id: 'M064', cloId: '71ISDT40903.CLO4', skillId: 'IS2020_PM04', level: 2, confidence: 0.83, model: 'e5+gemini-flash', status: 'pending', reason: 'Phân tích Fit-Gap giữa quy trình doanh nghiệp và giải pháp phần mềm.' },
  { id: 'M065', cloId: '71ISDT40903.CLO5', skillId: 'ONET_2C3D', level: 2, confidence: 0.77, model: 'e5+gemini-flash', status: 'pending', reason: 'Quản lý thay đổi và đào tạo người dùng trong triển khai hệ thống mới.' }
];

export const COURSES_BY_CODE = Object.fromEntries(COURSES.map(c => [c.code, c]));

export function getAllClos() {
  const list = [];
  for (const c of COURSES) {
    for (const clo of c.clos) {
      list.push({ ...clo, courseCode: c.code, courseName: c.name, credits: c.credits, semester: c.semester });
    }
  }
  return list;
}
