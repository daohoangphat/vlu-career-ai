// 26 Đề cương học phần chuẩn ngành Hệ thống thông tin - Khoa CNTT - Trường Đại học Văn Lang
// Tổng cộng: 131 Chuẩn đầu ra học phần (CLO) với thang đo nhận thức Bloom & bộ ánh xạ CLO -> Kỹ năng chuẩn (ESCO / IS2020 / O*NET)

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
    majorId: 'cntt_httt',
    code: '71ITBS10103',
    name: 'Nhập môn công nghệ thông tin',
    credits: 3,
    semester: 'HK1',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITBS10103.CLO1', bloom: 'Hiểu', text: 'Trình bày tổng quan về ngành Công nghệ thông tin, kiến trúc máy tính, hệ điều hành và các lĩnh vực ứng dụng trong thực tiễn.' },
      { id: '71ITBS10103.CLO2', bloom: 'Hiểu', text: 'Giải thích biểu diễn dữ liệu nhị phân, logic số và nguyên lý hoạt động cơ bản của phần cứng, phần mềm và mạng máy tính.' },
      { id: '71ITBS10103.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo các công cụ tin học văn phòng nâng cao, công cụ cộng tác trực tuyến và môi trường làm việc số phục vụ học tập.' },
      { id: '71ITBS10103.CLO4', bloom: 'Vận dụng', text: 'Áp dụng kỹ năng tìm kiếm, đánh giá thông tin số, trích dẫn tài liệu học thuật và tuân thủ đạo đức nghề nghiệp, an toàn thông tin cá nhân.' },
      { id: '71ITBS10103.CLO5', bloom: 'Vận dụng', text: 'Phối hợp làm việc nhóm, lập kế hoạch học tập và thuyết trình báo cáo chủ đề công nghệ thông tin trước lớp.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITBS10203',
    name: 'Cơ sở lập trình',
    credits: 3,
    semester: 'HK1',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITBS10203.CLO1', bloom: 'Hiểu', text: 'Trình bày các khái niệm nền tảng của lập trình cấu trúc gồm biến, kiểu dữ liệu, biểu thức, toán tử và cấu trúc điều khiển.' },
      { id: '71ITBS10203.CLO2', bloom: 'Vận dụng', text: 'Thiết kế lưu đồ thuật toán và chuyển đổi bài toán cơ bản thành chương trình hoàn chỉnh bằng ngôn ngữ lập trình C/C++ hoặc Python.' },
      { id: '71ITBS10203.CLO3', bloom: 'Vận dụng', text: 'Vận dụng hàm, tham số, mảng một chiều, mảng hai chiều và chuỗi ký tự để tổ chức mã nguồn rõ ràng, tái sử dụng được.' },
      { id: '71ITBS10203.CLO4', bloom: 'Phân tích', text: 'Thực hiện biên dịch, gỡ lỗi (debugging) và kiểm thử chương trình với các bộ dữ liệu đầu vào để phát hiện và khắc phục lỗi logic.' },
      { id: '71ITBS10203.CLO5', bloom: 'Vận dụng', text: 'Tuân thủ quy chuẩn trình bày mã nguồn sạch và rèn luyện tư duy giải quyết vấn đề bằng lập trình máy tính.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITMA10104',
    name: 'Toán cao cấp và ứng dụng',
    credits: 4,
    semester: 'HK1',
    group: 'Đại cương',
    clos: [
      { id: '71ITMA10104.CLO1', bloom: 'Hiểu', text: 'PI 2.3: Hiểu biết vững vàng kiến thức đạo hàm, cực trị, tích phân xác định, tích phân kép, tích phân đường, tích phân mặt, các phương trình vi phân cấp 1 và cấp 2' },
      { id: '71ITMA10104.CLO2', bloom: 'Vận dụng', text: 'PI 3.3: Vận dụng và thực hành đạo hàm, cực trị, tích phân xác định, tích phân kép, tích phân đường, tích phân mặt' },
      { id: '71ITMA10104.CLO3', bloom: 'Đánh giá', text: 'PI 5.1: Đánh giá và vận dụng thực hiện mô phỏng tính toán giải tích: đạo hàm, vi phân, tích phân và chuỗi số.' },
      { id: '71ITMA10104.CLO4', bloom: 'Vận dụng', text: 'PI 7.1: Khả năng vận dụng, giải quyết một số vấn đề tính toán đạo hàm, tích phân' },
      { id: '71ITMA10104.CLO5', bloom: 'Nhớ', text: 'PI 10.2: Thể hiện thái độ và tinh thần luôn học hỏi, nâng cao năng lực chuyên môn và cải tiến sáng tạo kỹ năng tính toán khoa học' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITNW30103',
    name: 'Nhập môn mạng máy tính và điện toán đám mây',
    credits: 3,
    semester: 'HK2',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITNW30103.CLO1', bloom: 'Hiểu', text: 'Giải thích mô hình tham chiếu OSI, bộ giao thức TCP/IP và nguyên lý truyền dữ liệu trong mạng cục bộ (LAN) và mạng diện rộng (WAN).' },
      { id: '71ITNW30103.CLO2', bloom: 'Vận dụng', text: 'Tính toán chia địa chỉ IP, cấu hình định tuyến cơ bản và kiểm tra kết nối mạng bằng các công cụ chẩn đoán mạng phổ biến.' },
      { id: '71ITNW30103.CLO3', bloom: 'Hiểu', text: 'Phân biệt các mô hình dịch vụ điện toán đám mây (IaaS, PaaS, SaaS) và các mô hình triển khai đám mây (Public, Private, Hybrid Cloud).' },
      { id: '71ITNW30103.CLO4', bloom: 'Vận dụng', text: 'Triển khai và cấu hình máy ảo, lưu trữ đám mây và dịch vụ ứng dụng cơ bản trên nền tảng Cloud (AWS, Azure hoặc Google Cloud).' },
      { id: '71ITNW30103.CLO5', bloom: 'Phân tích', text: 'Nhận diện các mối đe dọa bảo mật mạng và áp dụng biện pháp kiểm soát truy cập, tường lửa cơ bản để bảo vệ hạ tầng hệ thống.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITSE30103',
    name: 'Kỹ thuật lập trình',
    credits: 3,
    semester: 'HK2',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITSE30103.CLO1', bloom: 'Vận dụng', text: 'Vận dụng con trỏ, cấp phát bộ nhớ động và kiểu dữ liệu có cấu trúc (struct) để quản lý dữ liệu hiệu quả trong bộ nhớ.' },
      { id: '71ITSE30103.CLO2', bloom: 'Vận dụng', text: 'Xây dựng các hàm đệ quy, thuật toán tìm kiếm và sắp xếp cơ bản cho các bài toán xử lý dữ liệu phức tạp.' },
      { id: '71ITSE30103.CLO3', bloom: 'Vận dụng', text: 'Thực hiện đọc, ghi và xử lý dữ liệu trên tập tin văn bản và tập tin nhị phân kết hợp xử lý ngoại lệ an toàn.' },
      { id: '71ITSE30103.CLO4', bloom: 'Phân tích', text: 'Phân tích hiệu năng bộ nhớ, tối ưu hóa cấu trúc mã nguồn theo mô-đun và áp dụng kỹ thuật kiểm thử, gỡ lỗi chuyên sâu.' },
      { id: '71ITSE30103.CLO5', bloom: 'Sáng tạo', text: 'Phát triển ứng dụng quản lý hoàn chỉnh theo nhóm nhỏ, sử dụng công cụ quản lý phiên bản Git và viết tài liệu kỹ thuật.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITIS30103',
    name: 'Cơ sở dữ liệu',
    credits: 3,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITIS30103.CLO1', bloom: 'Vận dụng', text: 'Phát triển cơ sở dữ liệu vào việc xây dựng phần mềm theo đúng yêu cầu của doanh nghiệp' },
      { id: '71ITIS30103.CLO2', bloom: 'Đánh giá', text: 'Đề xuất các quy tắc chuẩn hóa hóa dữ liệu vào việc đánh giá thiết kế Cơ sở dữ liệu phù hợp cho việc xây dựng phần mềm' },
      { id: '71ITIS30103.CLO3', bloom: 'Vận dụng', text: 'Thực hiện trách nhiệm cá nhân vào việc thực hiện đồ án nhóm và giải quyết các vấn đề liên quan đến nhóm.' },
      { id: '71ITIS30103.CLO4', bloom: 'Vận dụng', text: 'Sử dụng thành thạo phần mềm Microsoft SQL Server Express 2014 trở lên vào việc thiết kế, lập trình, truy vấn Cơ sở dữ liệu.' },
      { id: '71ITIS30103.CLO5', bloom: 'Hiểu', text: 'Thể hiện ý thức tự rèn luyện học tập thường xuyên và nghiên cứu vào việc củng cố kiến thức, thường xuyên lên lớp đầy đủ và chuẩn bị cho giờ lên lớp theo yêu cầu của giảng viên.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITSE30303',
    name: 'Cấu trúc dữ liệu và giải thuật',
    credits: 3,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITSE30303.CLO1', bloom: 'Phân tích', text: 'Đánh giá độ phức tạp thời gian và không gian của thuật toán bằng ký pháp tiệm cận Big-O để lựa chọn giải pháp tối ưu.' },
      { id: '71ITSE30303.CLO2', bloom: 'Vận dụng', text: 'Cài đặt và ứng dụng các cấu trúc dữ liệu tuyến tính (danh sách liên kết, ngăn xếp, hàng đợi) vào giải quyết bài toán thực tế.' },
      { id: '71ITSE30303.CLO3', bloom: 'Vận dụng', text: 'Cài đặt và thao tác thành thạo với cây nhị phân tìm kiếm (BST), cây cân bằng (AVL), hàng đợi ưu tiên (Heap) và bảng băm (Hash Table).' },
      { id: '71ITSE30303.CLO4', bloom: 'Phân tích', text: 'Áp dụng các chiến lược thiết kế giải thuật (chia để trị, tham lam, quy hoạch động) và các thuật toán đồ thị (BFS, DFS, đường đi ngắn nhất).' },
      { id: '71ITSE30303.CLO5', bloom: 'Đánh giá', text: 'So sánh và lựa chọn cấu trúc dữ liệu cùng thuật toán phù hợp nhất cho yêu cầu hiệu năng của hệ thống phần mềm.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71MATL10053',
    name: 'Đại số tuyến tính và ứng dụng',
    credits: 3,
    semester: 'HK1',
    group: 'Đại cương',
    clos: [
      { id: '71MATL10053.CLO1', bloom: 'Vận dụng', text: 'Áp dụng kiến thức về ma trận và định thức để giải và biện luận hệ phương trình tuyến tính.' },
      { id: '71MATL10053.CLO2', bloom: 'Vận dụng', text: 'Áp dụng kiến thức về ma trận và không gian vector để giải các bài toán về ánh xạ tuyến tính, ma trận chéo hóa được và dấu của dạng toàn phương' },
      { id: '71MATL10053.CLO3', bloom: 'Vận dụng', text: 'Có khả năng giải quyết một số vấn đề thực tế' },
      { id: '71MATL10053.CLO4', bloom: 'Vận dụng', text: 'Có khả năng giải quyết một số vấn đề thực tế' },
      { id: '71MATL10053.CLO5', bloom: 'Hiểu', text: 'Rèn luyện ý thức tự học' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISBC30103',
    name: 'Nhập môn Hệ thống thông tin',
    credits: 3,
    semester: 'HK2',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ISBC30103.CLO1', bloom: 'Nhớ', text: 'Trình bày các thành phần của hệ thống thông tin và cách thức mà các thành phần làm việc với nhau để tạo thành hệ thống thông tin.' },
      { id: '71ISBC30103.CLO2', bloom: 'Hiểu', text: 'Giải thích vai trò then chốt của việc quản lý và khai thác giá trị của dữ liệu để hỗ trợ việc ra quyết định' },
      { id: '71ISBC30103.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo một hệ thống thông tin ở mức cơ bản để hiểu rõ quá trình xử lý và truyền tải dữ liệu và thông tin.' },
      { id: '71ISBC30103.CLO4', bloom: 'Phân tích', text: 'Phân tích mối liên hệ giữa các modules trong một hệ thống thông tin để giải quyết bài toán đặt ra.' },
      { id: '71ISBC30103.CLO5', bloom: 'Vận dụng', text: 'Chủ động học hỏi và nâng cao năng lực bản thân' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITMA10403',
    name: 'Toán rời rạc',
    credits: 4,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITMA10403.CLO1', bloom: 'Hiểu', text: 'Nắm vững logic mệnh đề, logic vị từ, các quy tắc suy diễn và phương pháp chứng minh toán học ứng dụng trong tin học.' },
      { id: '71ITMA10403.CLO2', bloom: 'Vận dụng', text: 'Vận dụng lý thuyết tập hợp, ánh xạ, quan hệ tương đương, quan hệ thứ tự và đại số Boole trong thiết kế mạch logic và cơ sở dữ liệu.' },
      { id: '71ITMA10403.CLO3', bloom: 'Vận dụng', text: 'Giải quyết các bài toán đếm tổ hợp, nguyên lý Dirichlet, hệ thức truy hồi và xác suất rời rạc.' },
      { id: '71ITMA10403.CLO4', bloom: 'Phân tích', text: 'Mô hình hóa bài toán thực tế bằng lý thuyết đồ thị và cây (đường đi Euler/Hamilton, cây khung nhỏ nhất, tô màu đồ thị).' },
      { id: '71ITMA10403.CLO5', bloom: 'Vận dụng', text: 'Ứng dụng tư duy suy luận rời rạc vào phân tích tính đúng đắn của thuật toán và hệ thống thông tin.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITSE30203',
    name: 'Lập trình hướng đối tượng',
    credits: 3,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITSE30203.CLO1', bloom: 'Hiểu', text: 'Giải thích 4 tính chất cốt lõi của lập trình hướng đối tượng (đóng gói, kế thừa, đa hình, trừu tượng) và mối quan hệ giữa các lớp.' },
      { id: '71ITSE30203.CLO2', bloom: 'Vận dụng', text: 'Phân tích bài toán thực tế, thiết kế biểu đồ lớp UML và cài đặt các lớp, giao diện (Interface), lớp trừu tượng bằng Java hoặc C#.' },
      { id: '71ITSE30203.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo xử lý ngoại lệ, lập trình tổng quát (Generics), tập hợp dữ liệu (Collections) và đọc ghi luồng dữ liệu hướng đối tượng.' },
      { id: '71ITSE30203.CLO4', bloom: 'Phân tích', text: 'Áp dụng nguyên lý SOLID và các mẫu thiết kế cơ bản (Design Patterns) nhằm nâng cao tính mở rộng và bảo trì của phần mềm.' },
      { id: '71ITSE30203.CLO5', bloom: 'Sáng tạo', text: 'Xây dựng ứng dụng hướng đối tượng hoàn chỉnh có giao diện và lưu trữ dữ liệu theo quy trình làm việc nhóm chuyên nghiệp.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITDS30103',
    name: 'Các nền tảng phát triển phần mềm',
    credits: 3,
    semester: 'HK3',
    group: 'Cơ sở ngành',
    clos: [
      { id: '71ITDS30103.CLO1', bloom: 'Vận dụng', text: 'Đề xuất các kiến thức về các mô hình dịch vụ của điện toán đám mây' },
      { id: '71ITDS30103.CLO2', bloom: 'Sáng tạo', text: 'Xây dựng giải pháp phát triển phần mềm ứng dụng công nghệ mới của mô hình dịch vụ điện toán đám mây.' },
      { id: '71ITDS30103.CLO3', bloom: 'Vận dụng', text: 'Thiết lập các yêu cầu về các công nghệ mới trên nền tảng điện toán đám mây để hỗ trợ sinh viên định hướng cho các môn học của chuyên ngành sau này.' },
      { id: '71ITDS30103.CLO4', bloom: 'Vận dụng', text: 'Sử dụng môi trường ảo để thực hành cài đặt và làm việc với các phần mềm ứng dụng về code, database, mạng máy tính, IoT, trí tuệ nhân tạo và machine learning trên nền tảng điện toán đám mây.' },
      { id: '71ITDS30103.CLO5', bloom: 'Hiểu', text: 'Thể hiện ý thức tự rèn luyện học tập thường xuyên và chủ động nghiên cứu để củng cố kiến thức, nâng cao năng lực bản thân, thường xuyên lên lớp đầy đủ và chuẩn bị cho giờ lên lớp theo yêu cầu của giảng viên.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITIS30203',
    name: 'Hệ quản trị cơ sở dữ liệu',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITIS30203.CLO1', bloom: 'Vận dụng', text: 'Phát triển cơ sở dữ liệu vào việc phân tích và thiết kế cơ sở dữ liệu dựa trên các vấn đề về phụ thuộc hàm như cách xác định phụ thuộc hàm, các hệ luật dẫn, tìm bao đóng, tìm khóa, tìm phủ tối thiểu, tối ưu hóa câu truy vấn.' },
      { id: '71ITIS30203.CLO2', bloom: 'Sáng tạo', text: 'Đề xuất các giải pháp bảo mật vào việc quản trị cơ sở dữ liệu và đảm bảo tính an toàn dữ liệu.' },
      { id: '71ITIS30203.CLO3', bloom: 'Vận dụng', text: 'Thực hiện trách nhiệm cá nhân vào việc thực hiện đồ án nhóm và giải quyết các vấn đề liên quan đến nhóm' },
      { id: '71ITIS30203.CLO4', bloom: 'Vận dụng', text: 'Sử dụng thành thạo phần mềm Microsoft SQL Server Express 2014 trở lên vào việc lập trình, truy vấn Cơ sở dữ liệu nâng cao.' },
      { id: '71ITIS30203.CLO5', bloom: 'Hiểu', text: 'Thể hiện ý thức tự rèn luyện học tập thường xuyên và nghiên cứu vào việc củng cố kiến thức, thường xuyên lên lớp đầy đủ và chuẩn bị cho giờ lên lớp theo yêu cầu của giảng viên.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITSE30503',
    name: 'Lập trình ứng dụng web',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITSE30503.CLO1', bloom: 'Vận dụng', text: 'Sử dụng các kiến thức cơ bản về HTML, CSS, JS và các kỹ thuật thiết kế website nhằm phát triển Web theo nhu cầu thị trường.' },
      { id: '71ITSE30503.CLO2', bloom: 'Vận dụng', text: 'Áp dụng các mô hình website, kiến trúc và các nguyên tắc hoạt động truyền và nhận dữ liệu vào quá trình xây dựng website.' },
      { id: '71ITSE30503.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo các ngôn ngữ lập trình PHP và kết nối Cơ sở dữ liệu MySQL để phát triển Website.' },
      { id: '71ITSE30503.CLO4', bloom: 'Vận dụng', text: 'Thực hiện đầy đủ vai trò và trách nhiệm của cá nhân để đạt mục tiêu chung.' },
      { id: '71ITSE30503.CLO5', bloom: 'Hiểu', text: 'Thể hiện ý thức sẵn sàng trao đổi, chia sẻ và học tập từ người khác trong mọi tình huống.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITSE41103',
    name: 'Kỹ thuật lấy yêu cầu',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITSE41103.CLO1', bloom: 'Vận dụng', text: 'Đề xuất danh sách các yêu cầu của sản phẩm CNTT để đáp ứng đúng nhu cầu của các bên liên quan, đặc biệt là khách hàng và người sử dụng.' },
      { id: '71ITSE41103.CLO2', bloom: 'Vận dụng', text: 'Đặc tả danh sách các yêu cầu của sản phẩm CNTT theo độ ưu tiên từ cao tới thấp trong các tài liệu liên quan để đáp ứng nhu cầu của các bên liên quan, đặc biệt là khách hàng và người sử dụng.' },
      { id: '71ITSE41103.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo công cụ để mô hình hóa các yêu cầu và mô phỏng (Prototyping) sản phẩm CNTT trong giai đoạn lấy yêu cầu.' },
      { id: '71ITSE41103.CLO4', bloom: 'Hiểu', text: 'Diễn đạt nội dung các yêu cầu của sản phẩm CNTT chính xác, rõ ràng để các bên liên quan hiểu rõ và xác nhận.' },
      { id: '71ITSE41103.CLO5', bloom: 'Hiểu', text: 'Thể hiện tinh thần chủ động cập nhật các kiến thức liên quan để xây dựng các yêu cầu của sản phẩm CNTT đáp ứng đúng nhu cầu của các bên liên quan.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISBC30203',
    name: 'Phân tích và thiết kế hệ thống',
    credits: 3,
    semester: 'HK4',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISBC30203.CLO1', bloom: 'Phân tích', text: 'Khảo sát nghiệp vụ và vẽ sơ đồ luồng dữ liệu (DFD) từ mức ngữ cảnh đến mức chi tiết.' },
      { id: '71ISBC30203.CLO2', bloom: 'Vận dụng', text: 'Xây dựng bộ sơ đồ UML chuẩn (Use Case, Activity, Sequence, Class Diagram) đặc tả hành vi và cấu trúc hệ thống.' },
      { id: '71ISBC30203.CLO3', bloom: 'Phân tích', text: 'Thiết kế kiến trúc phân tầng, giao diện người dùng và ánh xạ lớp đối tượng xuống lược đồ CSDL.' },
      { id: '71ISBC30203.CLO4', bloom: 'Đánh giá', text: 'Đánh giá tính nhất quán giữa yêu cầu người dùng, kịch bản kiểm thử và thiết kế hệ thống.' },
      { id: '71ISBC30203.CLO5', bloom: 'Vận dụng', text: 'Phối hợp nhóm xây dựng hồ sơ phân tích thiết kế hoàn chỉnh cho một bài toán hệ thống thông tin.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40103',
    name: 'Nhập môn chuyển đổi số',
    credits: 3,
    semester: 'HK6',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40103.CLO1', bloom: 'Hiểu', text: 'Hiểu được khái niệm và vai trò của chuyển đổi số trong doanh nghiệp và xã hội.' },
      { id: '71ISDT40103.CLO2', bloom: 'Phân tích', text: 'Phân tích và mô tả được các xu hướng công nghệ then chốt thúc đẩy quá trình chuyển đổi số' },
      { id: '71ISDT40103.CLO3', bloom: 'Phân tích', text: 'Phân tích mức độ sẵn sàng về mặt công nghệ, nhân lực và quy trình của một tổ chức để thực hiện chuyển đổi số.' },
      { id: '71ISDT40103.CLO4', bloom: 'Hiểu', text: 'Thể hiện khả năng làm việc nhóm hiệu quả trong bối cảnh chuyển đổi số' },
      { id: '71ISDT40103.CLO5', bloom: 'Vận dụng', text: 'Chủ động học hỏi và nâng cao năng lực bản thân trong thời đại số' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40203',
    name: 'Quản lý quy trình nghiệp vụ',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40203.CLO1', bloom: 'Phân tích', text: 'Phân tích các quy trình nghiệp vụ để hiểu rõ hiện trạng vận hành của tổ chức, phục vụ cho việc đánh giá quy trình nghiệp vụ và đề xuất các giải pháp CNTT tương ứng.' },
      { id: '71ISDT40203.CLO2', bloom: 'Vận dụng', text: 'Vận dụng kiến thức quản lý quy trình nghiệp vụ vào việc khảo sát, phân tích, đánh giá việc quản lý các nghiệp vụ để đưa ra các đề xuất phù hợp cho tổ chức.' },
      { id: '71ISDT40203.CLO3', bloom: 'Vận dụng', text: 'Phối hợp thành thạo các kỹ năng tra cứu, thu thập, phân tích và xử lý thông tin trong việc khai phá, đặc tả các quy trình nghiệp vụ hỗ trợ quy trình ra quyết định trong tổ chức.' },
      { id: '71ISDT40203.CLO4', bloom: 'Vận dụng', text: 'Sử dụng thành thạo các công cụ mô hình hóa quy trình nghiệp vụ để biểu thị thông tin chính xác, hiệu quả.' },
      { id: '71ISDT40203.CLO5', bloom: 'Hiểu', text: 'Thể hiện thái độ học tập tích cực, chủ động, sẵn sàng học hỏi và chia sẻ để cùng tiến bộ.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40403',
    name: 'Hoạch định nguồn lực doanh nghiệp',
    credits: 3,
    semester: 'HK6',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40403.CLO1', bloom: 'Hiểu', text: 'Giải thích kiến trúc phân hệ cốt lõi của hệ thống ERP (Bán hàng, Mua hàng, Kho, Kế toán, Nhân sự).' },
      { id: '71ISDT40403.CLO2', bloom: 'Vận dụng', text: 'Cấu hình và vận hành quy trình nghiệp vụ liên phòng ban trên nền tảng ERP thực tế (Odoo/SAP).' },
      { id: '71ISDT40403.CLO3', bloom: 'Phân tích', text: 'Phân tích dữ liệu vận hành từ hệ thống MIS/ERP để xây dựng báo cáo Kinh doanh thông minh (BI).' },
      { id: '71ISDT40403.CLO4', bloom: 'Đánh giá', text: 'Đánh giá mức độ phù hợp (Fit-Gap) giữa quy trình doanh nghiệp và giải pháp ERP khi triển khai chuyển đổi số.' },
      { id: '71ISDT40403.CLO5', bloom: 'Vận dụng', text: 'Trình bày phương án triển khai ERP, quản lý thay đổi và đào tạo người dùng cuối.' },
      { id: '71ISDT40403.CLO6', bloom: 'Hiểu', text: 'Thể hiện tinh thần làm việc tích cực và cầu tiến thông qua hoàn thành các công việc cá nhân và nhóm.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40703',
    name: 'Phân tích dữ liệu',
    credits: 3,
    semester: 'HK5',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40703.CLO1', bloom: 'Nhớ', text: 'Xác định rõ nguồn dữ liệu, và danh sách dữ liệu cần thu thập để phân tích.' },
      { id: '71ISDT40703.CLO2', bloom: 'Vận dụng', text: 'Vận dụng các kỹ thuật và phương pháp để phân tích và biểu thị trực quan dữ liệu hiệu quả' },
      { id: '71ISDT40703.CLO3', bloom: 'Vận dụng', text: 'Sử dụng thành thạo các thư viện phân tích dữ liệu như Numpy, Pandas, matplotlib' },
      { id: '71ISDT40703.CLO4', bloom: 'Phân tích', text: 'Xác định được vấn đề và nguyên nhân cốt lõi của vấn đề dựa trên nền tảng dữ liệu' },
      { id: '71ISDT40703.CLO5', bloom: 'Hiểu', text: 'Hình thành được đức tính cẩn thận, trung thực, kiên trì, trách nhiệm trong công việc, và đạo đức nghề nghiệp.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40303',
    name: 'Hệ quản trị CSDL nâng cao',
    credits: 3,
    semester: 'HK8',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40303.CLO1', bloom: 'Phân tích', text: 'Phân tích các nguyên tắc hoạt động, kiến trúc phân tán và các thành phần cốt lõi của một hệ quản trị cơ sở dữ liệu phân tán so với hệ quản trị cơ sở dữ liệu tập trung.' },
      { id: '71ISDT40303.CLO2', bloom: 'Vận dụng', text: 'Áp dụng các phương pháp như phân tán dữ liệu, tối ưu hóa truy vấn và xử lý giao dịch trong hệ thống cơ sở dữ liệu phân tán, đảm bảo tính nhất quán và sẵn sàng cao của dữ liệu.' },
      { id: '71ISDT40303.CLO3', bloom: 'Vận dụng', text: 'Thành thạo công cụ, phần mềm hệ quản trị cơ sở dữ liệu để thực hiện phân tán dữ liệu, truy vấn phức tạp trong môi trường cơ sở dữ liệu phân tán và tối ưu hóa hiệu suất hệ thống.' },
      { id: '71ISDT40303.CLO4', bloom: 'Vận dụng', text: 'Giao tiếp và làm việc nhóm hiệu quả để đạt mục tiêu chung.' },
      { id: '71ISDT40303.CLO5', bloom: 'Hiểu', text: 'Thể hiện tinh thần học hỏi suốt đời và trách nhiệm nghề nghiệp.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40503',
    name: 'Lý thuyết hệ thống thông tin và thực tiễn',
    credits: 3,
    semester: 'HK7',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40503.CLO1', bloom: 'Hiểu', text: 'Giải thích các lý thuyết nền tảng của ngành Hệ thống thông tin (TAM, UTAUT, TOE, mô hình thành công HTTT DeLone & McLean).' },
      { id: '71ISDT40503.CLO2', bloom: 'Phân tích', text: 'Phân tích mối liên kết giữa chiến lược kinh doanh, kiến trúc doanh nghiệp và hạ tầng hệ thống thông tin trong tổ chức hiện đại.' },
      { id: '71ISDT40503.CLO3', bloom: 'Phân tích', text: 'Nghiên cứu tình huống thực tiễn (Case Study) về triển khai, quản trị và đổi mới hệ thống thông tin tại doanh nghiệp Việt Nam và quốc tế.' },
      { id: '71ISDT40503.CLO4', bloom: 'Đánh giá', text: 'Đánh giá hiệu quả đầu tư CNTT, quản trị rủi ro công nghệ, tuân thủ pháp lý và tác động xã hội của hệ thống thông tin.' },
      { id: '71ISDT40503.CLO5', bloom: 'Sáng tạo', text: 'Xây dựng báo cáo nghiên cứu ứng dụng và đề xuất giải pháp cải tiến hệ thống thông tin dựa trên bằng chứng thực tiễn.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISDT40603',
    name: 'Quản lý dự án hệ thống thông tin',
    credits: 3,
    semester: 'HK7',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISDT40603.CLO1', bloom: 'Hiểu', text: 'Trình bày vòng đời dự án CNTT, các lĩnh vực tri thức quản lý dự án theo chuẩn PMBOK và phương pháp luận Waterfall, Agile/Scrum.' },
      { id: '71ISDT40603.CLO2', bloom: 'Vận dụng', text: 'Lập kế hoạch phạm vi dự án (WBS), ước lượng chi phí, phân bổ nguồn lực và xây dựng tiến độ (Gantt, đường găng CPM) bằng công cụ quản lý dự án.' },
      { id: '71ISDT40603.CLO3', bloom: 'Phân tích', text: 'Phân tích, đánh giá và xây dựng kế hoạch ứng phó rủi ro, quản lý chất lượng và quản lý thay đổi trong dự án hệ thống thông tin.' },
      { id: '71ISDT40603.CLO4', bloom: 'Vận dụng', text: 'Vận hành bảng công việc Sprint/Kanban (Jira/Trello), theo dõi tiến độ bằng phương pháp giá trị thu được (EVM) và báo cáo trạng thái dự án.' },
      { id: '71ISDT40603.CLO5', bloom: 'Đánh giá', text: 'Điều phối giao tiếp giữa các bên liên quan, lãnh đạo nhóm dự án và đánh giá nghiệm thu bàn giao hệ thống thông tin.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISGR40303',
    name: 'Chuyên đề Hệ thống thông tin Y tế',
    credits: 3,
    semester: 'HK8',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISGR40303.CLO1', bloom: 'Hiểu', text: 'Giải thích được hệ sinh thái y tế, các quy trình nghiệp vụ cốt lõi và vai trò của hệ thống thông tin y tế trong vận hành và quản trị bệnh viện.' },
      { id: '71ISGR40303.CLO2', bloom: 'Phân tích', text: 'Phân tích các phương pháp thu thập yêu cầu nghiệp vụ, và các kỹ thuật mô hình hóa phục vụ thiết kế kiến trúc dữ liệu và quy trình cho phần mềm y tế.' },
      { id: '71ISGR40303.CLO3', bloom: 'Vận dụng', text: 'Thiết kế kiến trúc dữ liệu và quy trình cho hệ thống thông tin y tế.' },
      { id: '71ISGR40303.CLO4', bloom: 'Vận dụng', text: 'Phát triển các mô-đun cốt lõi của hệ thống thông tin y tế.' },
      { id: '71ISGR40303.CLO5', bloom: 'Vận dụng', text: 'Chủ động nâng cao năng lực chuyên môn và cập nhật kiến thức mới trong lĩnh vực hệ thống thông tin y tế.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ITIS30503',
    name: 'Chuyên đề Thương mại điện tử',
    credits: 3,
    semester: 'HK7',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ITIS30503.CLO1', bloom: 'Hiểu', text: 'Phân loại các mô hình kinh doanh thương mại điện tử (B2C, B2B, C2C, O2O, Social Commerce) và hệ sinh thái sàn TMĐT hiện đại.' },
      { id: '71ITIS30503.CLO2', bloom: 'Vận dụng', text: 'Thiết kế và triển khai hệ thống gian hàng thương mại điện tử tích hợp giỏ hàng, quản lý đơn hàng, vận chuyển và cổng thanh toán trực tuyến.' },
      { id: '71ITIS30503.CLO3', bloom: 'Phân tích', text: 'Phân tích hành vi mua sắm trực tuyến, phễu chuyển đổi (Conversion Funnel) và đo lường hiệu quả chiến dịch bằng công cụ phân tích số.' },
      { id: '71ITIS30503.CLO4', bloom: 'Vận dụng', text: 'Áp dụng các tiêu chuẩn bảo mật giao dịch điện tử, bảo vệ dữ liệu khách hàng và quy định pháp luật về thương mại điện tử.' },
      { id: '71ITIS30503.CLO5', bloom: 'Sáng tạo', text: 'Xây dựng kế hoạch triển khai và vận hành giải pháp thương mại điện tử hoàn chỉnh cho một doanh nghiệp thực tế.' }
    ]
  },
  {
    majorId: 'cntt_httt',
    code: '71ISIN40104',
    name: 'Đồ án thực tập',
    credits: 4,
    semester: 'HK8',
    group: 'Chuyên ngành',
    clos: [
      { id: '71ISIN40104.CLO1', bloom: 'Phân tích', text: 'Khảo sát thực tế quy trình nghiệp vụ, thu thập yêu cầu và xác định bài toán hệ thống thông tin tại doanh nghiệp hoặc đơn vị thực tập.' },
      { id: '71ISIN40104.CLO2', bloom: 'Vận dụng', text: 'Vận dụng kiến thức phân tích thiết kế, cơ sở dữ liệu, lập trình và phân tích dữ liệu để xây dựng giải pháp hoặc phân hệ phần mềm hoàn chỉnh.' },
      { id: '71ISIN40104.CLO3', bloom: 'Vận dụng', text: 'Làm việc chuyên nghiệp trong môi trường doanh nghiệp theo quy trình Agile/Git, tuân thủ tiến độ, kỷ luật và tiêu chuẩn chất lượng sản phẩm.' },
      { id: '71ISIN40104.CLO4', bloom: 'Đánh giá', text: 'Thực hiện kiểm thử nghiệm thu, đánh giá kết quả triển khai sản phẩm và phản hồi cải tiến cùng người hướng dẫn doanh nghiệp.' },
      { id: '71ISIN40104.CLO5', bloom: 'Đánh giá', text: 'Soạn thảo báo cáo đồ án thực tập chuẩn học thuật và thuyết trình bảo vệ kết quả trước hội đồng đánh giá.' }
    ]
  }
];

// Ánh xạ CLO -> Kỹ năng chuẩn khởi tạo ban đầu (dữ liệu seed, một phần đã duyệt, một phần chờ chuyên gia duyệt)
// Chuyên gia có thể duyệt/sửa/từ chối ngay trên giao diện và kết quả lập tức cập nhật vào hồ sơ sinh viên!
export const INITIAL_CLO_MAPPINGS = [
  // 71ITSE30503 - Lập trình ứng dụng Web
  { id: 'M001', cloId: '71ITSE30503.CLO1', skillId: 'ESCO_92f1a104', level: 2, confidence: 0.85, model: 'seed', status: 'approved', reason: 'CLO trình bày kiến trúc Client-Server và cấu trúc Web hiện đại — nền tảng phát triển Web Full-stack.' },
  { id: 'M002', cloId: '71ITSE30503.CLO2', skillId: 'ESCO_71c8b210', level: 3, confidence: 0.91, model: 'seed', status: 'approved', reason: 'Xây dựng trực tiếp giao diện HTML5, CSS3, JavaScript và responsive tương ứng kỹ năng Front-end.' },
  { id: 'M003', cloId: '71ITSE30503.CLO3', skillId: 'ESCO_4350c38d', level: 3, confidence: 0.93, model: 'seed', status: 'approved', reason: 'Sử dụng thành thạo PHP kết nối MySQL xây dựng Website động — khớp trực tiếp kỹ năng ESCO Lập trình PHP & Web Backend.' },
  { id: 'M004', cloId: '71ITSE30503.CLO3', skillId: 'ESCO_92f1a104', level: 3, confidence: 0.86, model: 'seed', status: 'approved', reason: 'Kết nối xử lý Backend với CSDL tạo hoàn chỉnh chức năng ứng dụng Web Full-stack.' },
  { id: 'M005', cloId: '71ITSE30503.CLO4', skillId: 'IS2020_SEC01', level: 2, confidence: 0.88, model: 'seed', status: 'approved', reason: 'Phòng chống SQL Injection, XSS và thiết lập xác thực/phân quyền Web.' },
  { id: 'M006', cloId: '71ITSE30503.CLO5', skillId: 'ESCO_git001', level: 2, confidence: 0.84, model: 'seed', status: 'approved', reason: 'Thực hành quản lý mã nguồn nhóm bằng Git trong dự án Web thực tế.' },
  { id: 'M007', cloId: '71ITSE30503.CLO5', skillId: 'ONET_2B2C', level: 2, confidence: 0.81, model: 'seed', status: 'pending', reason: 'Phối hợp làm việc nhóm phát triển và triển khai sản phẩm Web hoàn chỉnh.' },

  // 71ITDS30103 - Các nền tảng phát triển phần mềm
  { id: 'M008', cloId: '71ITDS30103.CLO1', skillId: 'ESCO_66d2e119', level: 2, confidence: 0.86, model: 'seed', status: 'approved', reason: 'Hiểu kiến trúc .NET/JVM làm nền tảng lập trình ứng dụng doanh nghiệp.' },
  { id: 'M009', cloId: '71ITDS30103.CLO2', skillId: 'ESCO_24a9d801', level: 3, confidence: 0.92, model: 'seed', status: 'approved', reason: 'Vận dụng OOP, Design Patterns và SOLID vào kiến trúc phần mềm.' },
  { id: 'M010', cloId: '71ITDS30103.CLO2', skillId: 'ESCO_66d2e119', level: 3, confidence: 0.89, model: 'seed', status: 'approved', reason: 'Thực hành trực tiếp phát triển ứng dụng trên ngôn ngữ C# / .NET.' },
  { id: 'M011', cloId: '71ITDS30103.CLO3', skillId: 'ESCO_api02', level: 3, confidence: 0.90, model: 'seed', status: 'approved', reason: 'Xây dựng và tích hợp dịch vụ RESTful API trao đổi dữ liệu JSON.' },
  { id: 'M012', cloId: '71ITDS30103.CLO4', skillId: 'ESCO_qa001', level: 2, confidence: 0.79, model: 'seed', status: 'pending', reason: 'Thực hành Unit Test và gỡ lỗi kiểm soát chất lượng phần mềm.' },
  { id: 'M013', cloId: '71ITDS30103.CLO4', skillId: 'ESCO_git001', level: 2, confidence: 0.83, model: 'seed', status: 'approved', reason: 'Kiểm soát phiên bản mã nguồn trên Git.' },
  { id: 'M014', cloId: '71ITDS30103.CLO5', skillId: 'IS2020_DEV01', level: 2, confidence: 0.87, model: 'seed', status: 'approved', reason: 'Áp dụng quy trình Agile/Scrum trong thực hành phát triển phần mềm.' },

  // 71ITIS30103 - Cơ sở dữ liệu
  { id: 'M015', cloId: '71ITIS30103.CLO1', skillId: 'ESCO_db101', level: 2, confidence: 0.88, model: 'seed', status: 'approved', reason: 'Nắm vững nền tảng mô hình quan hệ và toàn vẹn dữ liệu.' },
  { id: 'M016', cloId: '71ITIS30103.CLO2', skillId: 'ESCO_db101', level: 3, confidence: 0.93, model: 'seed', status: 'approved', reason: 'Thiết kế mô hình ERD và chuyển đổi sang lược đồ CSDL quan hệ.' },
  { id: 'M017', cloId: '71ITIS30103.CLO3', skillId: 'ESCO_db101', level: 3, confidence: 0.90, model: 'seed', status: 'approved', reason: 'Chuẩn hóa lược đồ CSDL 3NF/BCNF loại bỏ dị thường dữ liệu.' },
  { id: 'M018', cloId: '71ITIS30103.CLO4', skillId: 'ESCO_sql202', level: 3, confidence: 0.94, model: 'seed', status: 'approved', reason: 'Viết thành thạo truy vấn SQL nhiều bảng (Join, Subquery, Group By).' },
  { id: 'M019', cloId: '71ITIS30103.CLO5', skillId: 'ONET_2A1B', level: 2, confidence: 0.76, model: 'seed', status: 'pending', reason: 'Trình bày báo cáo thiết kế CSDL cho bài toán quản lý thực tế.' },

  // 71ITIS30203 - Hệ quản trị cơ sở dữ liệu
  { id: 'M020', cloId: '71ITIS30203.CLO1', skillId: 'ESCO_sql202', level: 2, confidence: 0.86, model: 'seed', status: 'approved', reason: 'Hiểu cơ chế ACID và kiến trúc hệ quản trị SQL Server.' },
  { id: 'M021', cloId: '71ITIS30203.CLO2', skillId: 'ESCO_sql202', level: 3, confidence: 0.92, model: 'seed', status: 'approved', reason: 'Lập trình Stored Procedure, Function và Trigger xử lý nghiệp vụ trên DBMS.' },
  { id: 'M022', cloId: '71ITIS30203.CLO3', skillId: 'ESCO_sql202', level: 3, confidence: 0.89, model: 'seed', status: 'approved', reason: 'Tối ưu truy vấn SQL bằng Index và phân tích Execution Plan.' },
  { id: 'M023', cloId: '71ITIS30203.CLO4', skillId: 'IS2020_DM02', level: 3, confidence: 0.88, model: 'seed', status: 'approved', reason: 'Thiết lập phân quyền truy cập, sao lưu và phục hồi bảo mật dữ liệu.' },
  { id: 'M024', cloId: '71ITIS30203.CLO5', skillId: 'ONET_2B1A', level: 2, confidence: 0.75, model: 'seed', status: 'pending', reason: 'Đánh giá rủi ro khóa chết và đề xuất giải pháp quản trị CSDL.' },

  // 71ISBC30103 - Nhập môn hệ thống thông tin
  { id: 'M025', cloId: '71ISBC30103.CLO1', skillId: 'IS2020_FND01', level: 2, confidence: 0.82, model: 'seed', status: 'pending', reason: 'Sinh viên trình bày và nhận diện được các thành phần cấu trúc của hệ thống thông tin.' },
  { id: 'M026', cloId: '71ISBC30103.CLO2', skillId: 'IS2020_ERP03', level: 2, confidence: 0.81, model: 'seed', status: 'approved', reason: 'Phân loại các hệ thống thông tin doanh nghiệp MIS, DSS, ERP, CRM.' },
  { id: 'M027', cloId: '71ISBC30103.CLO3', skillId: 'ESCO_cld01', level: 2, confidence: 0.83, model: 'seed', status: 'approved', reason: 'Giải thích vai trò điện toán đám mây trong chuyển đổi số doanh nghiệp.' },
  { id: 'M028', cloId: '71ISBC30103.CLO4', skillId: 'IS2020_SEC01', level: 2, confidence: 0.84, model: 'seed', status: 'approved', reason: 'Nhận diện nguy cơ an toàn thông tin và kiểm soát rủi ro hệ thống.' },
  { id: 'M029', cloId: '71ISBC30103.CLO5', skillId: 'ONET_2A1B', level: 2, confidence: 0.80, model: 'seed', status: 'approved', reason: 'Thuyết trình phân tích tình huống ứng dụng HTTT theo nhóm.' },

  // 71ITSE41103 - Kỹ thuật lấy yêu cầu
  { id: 'M030', cloId: '71ITSE41103.CLO1', skillId: 'IS2020_BA01', level: 2, confidence: 0.89, model: 'seed', status: 'approved', reason: 'Phân biệt chính xác các loại yêu cầu nghiệp vụ, chức năng và phi chức năng.' },
  { id: 'M031', cloId: '71ITSE41103.CLO2', skillId: 'IS2020_BA01', level: 3, confidence: 0.91, model: 'seed', status: 'approved', reason: 'Áp dụng kỹ thuật phỏng vấn, workshop khơi gợi yêu cầu từ các bên liên quan.' },
  { id: 'M032', cloId: '71ITSE41103.CLO2', skillId: 'ONET_2A1B', level: 3, confidence: 0.86, model: 'seed', status: 'approved', reason: 'Giao tiếp trực tiếp, phỏng vấn và tổng hợp thông tin với khách hàng/stakeholders.' },
  { id: 'M033', cloId: '71ITSE41103.CLO3', skillId: 'IS2020_BA01', level: 3, confidence: 0.95, model: 'seed', status: 'approved', reason: 'Soạn thảo tài liệu SRS/BRD, User Stories và Acceptance Criteria.' },
  { id: 'M034', cloId: '71ITSE41103.CLO4', skillId: 'ESCO_ux01', level: 3, confidence: 0.90, model: 'seed', status: 'approved', reason: 'Thiết kế Wireframe và Prototype trực quan trên Figma.' },
  { id: 'M035', cloId: '71ITSE41103.CLO5', skillId: 'IS2020_PM04', level: 3, confidence: 0.85, model: 'seed', status: 'approved', reason: 'Thẩm định và quản lý độ ưu tiên sản phẩm cùng các bên liên quan.' },

  // 71ISDT40203 - Quản lý quy trình nghiệp vụ
  { id: 'M036', cloId: '71ISDT40203.CLO1', skillId: 'ESCO_bpm01', level: 2, confidence: 0.87, model: 'seed', status: 'approved', reason: 'Hiểu vòng đời quản trị quy trình nghiệp vụ (BPM).' },
  { id: 'M037', cloId: '71ISDT40203.CLO2', skillId: 'ESCO_bpm01', level: 3, confidence: 0.95, model: 'seed', status: 'approved', reason: 'Mô hình hóa trực tiếp quy trình nghiệp vụ chuẩn quốc tế BPMN 2.0.' },
  { id: 'M038', cloId: '71ISDT40203.CLO3', skillId: 'ONET_2B1A', level: 3, confidence: 0.84, model: 'seed', status: 'approved', reason: 'Phân tích điểm nghẽn và nguyên nhân gốc rễ trong quy trình vận hành.' },
  { id: 'M039', cloId: '71ISDT40203.CLO4', skillId: 'ESCO_bpm01', level: 3, confidence: 0.91, model: 'seed', status: 'approved', reason: 'Tái thiết kế quy trình To-Be và đo lường hiệu suất KPI.' },
  { id: 'M040', cloId: '71ISDT40203.CLO5', skillId: 'ONET_2A1B', level: 3, confidence: 0.83, model: 'seed', status: 'pending', reason: 'Thuyết trình bảo vệ phương án cải tiến quy trình trước hội đồng.' },

  // 71ISDT40703 - Phân tích dữ liệu
  { id: 'M041', cloId: '71ISDT40703.CLO1', skillId: 'ESCO_58e0c442', level: 3, confidence: 0.92, model: 'seed', status: 'approved', reason: 'Sử dụng Python (Pandas/NumPy) để thu thập và làm sạch tập dữ liệu thực tế.' },
  { id: 'M042', cloId: '71ISDT40703.CLO2', skillId: 'ESCO_stat02', level: 3, confidence: 0.90, model: 'seed', status: 'approved', reason: 'Phân tích EDA, thống kê mô tả và kiểm định giả thuyết trên dữ liệu.' },
  { id: 'M043', cloId: '71ISDT40703.CLO3', skillId: 'ESCO_da303', level: 3, confidence: 0.94, model: 'seed', status: 'approved', reason: 'Xây dựng Dashboard trực quan hóa dữ liệu trên Power BI / Tableau.' },
  { id: 'M044', cloId: '71ISDT40703.CLO4', skillId: 'ESCO_dm606', level: 2, confidence: 0.86, model: 'seed', status: 'approved', reason: 'Ứng dụng hồi quy, phân cụm và phân loại khai phá dữ liệu.' },
  { id: 'M045', cloId: '71ISDT40703.CLO5', skillId: 'ESCO_bi404', level: 2, confidence: 0.82, model: 'seed', status: 'pending', reason: 'Diễn giải insight dữ liệu thành khuyến nghị kinh doanh thông minh.' },

  // 71ITMA10104 - Toán cao cấp và ứng dụng
  { id: 'M046', cloId: '71ITMA10104.CLO1', skillId: 'ESCO_mth01', level: 2, confidence: 0.89, model: 'seed', status: 'approved', reason: 'Kiến thức nền tảng giải tích hàm một biến và nhiều biến.' },
  { id: 'M047', cloId: '71ITMA10104.CLO2', skillId: 'ESCO_mth01', level: 3, confidence: 0.87, model: 'seed', status: 'approved', reason: 'Giải bài toán tối ưu hóa ứng dụng trong kỹ thuật và kinh tế.' },
  { id: 'M048', cloId: '71ITMA10104.CLO3', skillId: 'ESCO_stat02', level: 2, confidence: 0.84, model: 'seed', status: 'approved', reason: 'Ứng dụng xác suất và phân phối thống kê mô hình hóa biến ngẫu nhiên.' },
  { id: 'M049', cloId: '71ITMA10104.CLO4', skillId: 'IS2020_ALG01', level: 2, confidence: 0.77, model: 'seed', status: 'pending', reason: 'Chuyển đổi bài toán thực tế thành mô hình toán học tính toán.' },
  { id: 'M050', cloId: '71ITMA10104.CLO5', skillId: 'ONET_2B1A', level: 2, confidence: 0.78, model: 'seed', status: 'approved', reason: 'Tư duy logic suy diễn chặt chẽ trong giải quyết vấn đề.' },

  // 71MATL10053 - Đại số tuyến tính và ứng dụng
  { id: 'M051', cloId: '71MATL10053.CLO1', skillId: 'ESCO_mth01', level: 2, confidence: 0.88, model: 'seed', status: 'approved', reason: 'Thành thạo phép toán ma trận và hệ phương trình tuyến tính.' },
  { id: 'M052', cloId: '71MATL10053.CLO2', skillId: 'ESCO_mth01', level: 3, confidence: 0.85, model: 'seed', status: 'approved', reason: 'Hiểu không gian vector và tích vô hướng ứng dụng trong học máy/AI.' },
  { id: 'M053', cloId: '71MATL10053.CLO3', skillId: 'ESCO_dm606', level: 2, confidence: 0.74, model: 'seed', status: 'pending', reason: 'Ứng dụng phân rã ma trận và giảm chiều dữ liệu PCA.' },
  { id: 'M054', cloId: '71MATL10053.CLO4', skillId: 'IS2020_ALG01', level: 2, confidence: 0.80, model: 'seed', status: 'approved', reason: 'Mô hình hóa tính toán dữ liệu đa chiều bằng ma trận.' },
  { id: 'M055', cloId: '71MATL10053.CLO5', skillId: 'ONET_2C3D', level: 2, confidence: 0.81, model: 'seed', status: 'approved', reason: 'Tự học và đọc hiểu tài liệu chuyên ngành bằng tiếng Anh.' },

  // 71ISBC30203 - Phân tích và thiết kế hệ thống
  { id: 'M056', cloId: '71ISBC30203.CLO1', skillId: 'IS2020_SA02', level: 3, confidence: 0.93, model: 'seed', status: 'approved', reason: 'Xây dựng sơ đồ luồng dữ liệu DFD nhiều mức mô tả hệ thống.' },
  { id: 'M057', cloId: '71ISBC30203.CLO2', skillId: 'IS2020_SA02', level: 3, confidence: 0.95, model: 'seed', status: 'approved', reason: 'Thiết kế bộ sơ đồ UML chuẩn (Use Case, Sequence, Activity, Class).' },
  { id: 'M058', cloId: '71ISBC30203.CLO3', skillId: 'IS2020_FND01', level: 3, confidence: 0.87, model: 'seed', status: 'approved', reason: 'Thiết kế kiến trúc phân tầng và ánh xạ đối tượng xuống CSDL.' },
  { id: 'M059', cloId: '71ISBC30203.CLO4', skillId: 'ESCO_qa001', level: 2, confidence: 0.73, model: 'seed', status: 'pending', reason: 'Đối chiếu tính nhất quán giữa yêu cầu người dùng và kịch bản kiểm thử.' },
  { id: 'M060', cloId: '71ISBC30203.CLO5', skillId: 'ONET_2B2C', level: 3, confidence: 0.85, model: 'seed', status: 'approved', reason: 'Phối hợp nhóm hoàn thành hồ sơ phân tích thiết kế hệ thống.' },

  // 71ISDT40403 - Hoạch định nguồn lực doanh nghiệp
  { id: 'M061', cloId: '71ISDT40403.CLO1', skillId: 'IS2020_ERP03', level: 3, confidence: 0.94, model: 'seed', status: 'approved', reason: 'Hiểu sâu kiến trúc các phân hệ cốt lõi của hệ thống ERP.' },
  { id: 'M062', cloId: '71ISDT40403.CLO2', skillId: 'IS2020_ERP03', level: 3, confidence: 0.91, model: 'seed', status: 'approved', reason: 'Thực hành cấu hình quy trình doanh nghiệp trên Odoo/SAP.' },
  { id: 'M063', cloId: '71ISDT40403.CLO3', skillId: 'ESCO_bi404', level: 3, confidence: 0.89, model: 'seed', status: 'approved', reason: 'Xây dựng báo cáo quản trị Kinh doanh thông minh (BI) từ dữ liệu ERP.' },
  { id: 'M064', cloId: '71ISDT40403.CLO4', skillId: 'IS2020_PM04', level: 2, confidence: 0.83, model: 'seed', status: 'pending', reason: 'Phân tích Fit-Gap giữa quy trình doanh nghiệp và giải pháp phần mềm.' },
  { id: 'M065', cloId: '71ISDT40403.CLO5', skillId: 'ONET_2C3D', level: 2, confidence: 0.77, model: 'seed', status: 'pending', reason: 'Quản lý thay đổi và đào tạo người dùng trong triển khai hệ thống mới.' }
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
