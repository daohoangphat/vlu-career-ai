// Tầng Dữ liệu Từ điển Học vụ & Quy chuẩn Bảng điểm Cổng thông tin Đào tạo ĐH Văn Lang (online.vlu.edu.vn/Home/Marks)
// Tách biệt hoàn toàn dữ liệu tri thức học vụ khỏi mã nguồn thuật toán OCR / NLP.

export const VLU_COURSE_CODE_ALIASES = {
  '71ISBC30203': '71ITSE30803', // Phân tích và thiết kế hệ thống -> Phân tích và thiết kế hệ thống thông tin
  '71ISDT40403': '71ISDT40903'  // Hoạch định nguồn lực doanh nghiệp -> Hệ thống thông tin quản lý và ERP
};

export const KNOWN_VLU_COURSE_TITLES = {
  '71ENG010012': 'Anh văn dự bị (AV0)',
  '71ENG010000': 'Kiểm tra tiếng Anh đầu khóa',
  '71ENG110013': 'Anh văn 1 (AV1)',
  '71ENG210023': 'Anh văn 2 (AV2)',
  '71ENG310033': 'Anh văn 3 (AV3)',
  '71ENG410043': 'Anh văn 4 (AV4)',
  '71ENG510053': 'Anh văn 5 (AV5)',
  '71ENG610063': 'Anh văn 6 (AV6)',
  '71ITBS10103': 'Nhập môn công nghệ thông tin',
  '71ITBS10203': 'Cơ sở lập trình',
  '71SSK110023': 'Kỹ năng công dân toàn cầu',
  '71ITMA10104': 'Toán cao cấp và ứng dụng',
  '71ITNW30103': 'Nhập môn mạng máy tính và điện toán đám mây',
  '71ITSE30103': 'Kỹ thuật lập trình',
  '71ITIS30103': 'Cơ sở dữ liệu',
  '71ITSE30303': 'Cấu trúc dữ liệu và giải thuật',
  '71MATL10053': 'Đại số tuyến tính và ứng dụng',
  '71ISBC30103': 'Nhập môn Hệ thống thông tin',
  '71ITMA10403': 'Toán rời rạc',
  '71ITSE30203': 'Lập trình hướng đối tượng',
  '71ITDS30103': 'Các nền tảng phát triển phần mềm',
  '71ITIS30203': 'Hệ quản trị cơ sở dữ liệu',
  '71ITSE30503': 'Lập trình ứng dụng Web',
  '71ITSE41103': 'Kỹ thuật lấy yêu cầu',
  '71ISBC30203': 'Phân tích và thiết kế hệ thống',
  '71ISDT40103': 'Nhập môn chuyển đổi số',
  '71ISDT40203': 'Quản lý quy trình nghiệp vụ',
  '71ISDT40403': 'Hoạch định nguồn lực doanh nghiệp',
  '71ISDT40703': 'Phân tích dữ liệu',
  '71ISDT40303': 'Hệ quản trị CSDL nâng cao',
  '71ISDT40503': 'Lý thuyết hệ thống thông tin và thực tiễn',
  '71ISDT40603': 'Quản lý dự án hệ thống thông tin',
  '71ISGR40303': 'Chuyên đề Hệ thống thông tin Y tế',
  '71ITIS30503': 'Chuyên đề Thương mại điện tử',
  '71ISIN40104': 'Đồ án thực tập',
  '71ISGR40106': 'Đồ án tốt nghiệp',
  '71ENVH10012': 'Môi trường và con người',
  '71LAWG10012': 'Pháp luật đại cương',
  '71POLP10013': 'Triết học Mác-Lênin',
  '71POLE10022': 'Kinh tế chính trị Mác-Lênin',
  '71POLS10032': 'Chủ nghĩa xã hội khoa học',
  '71POLH10042': 'Tư tưởng Hồ Chí Minh',
  '71POLC10052': 'Lịch sử Đảng Cộng sản Việt Nam',
  '71NAD110013': 'GDQP1: Đường lối QP và AN của ĐCSVN',
  '71NAD210022': 'GDQP2: Công tác quốc phòng và an ninh',
  '71NAD310032': 'GDQP3: Quân sự chung',
  '71NAD410044': 'GDQP4: Kỹ thuật chiến đấu bộ binh và chiến thuật',
  '71PEFU10082': 'Futsal',
  '71PESW10042': 'Bơi lội',
  '71PEKC10062': 'Cờ vua'
};

export const LETTER_GRADE_TO_10 = {
  'A+': 9.5,
  'A': 8.8,
  'B+': 8.2,
  'B': 7.5,
  'C+': 6.7,
  'C': 6.0,
  'D+': 5.2,
  'D': 5.0,
  'F': 2.5
};

// Bộ luật ánh xạ ngữ nghĩa trực tiếp cho các học phần phổ biến trên Cổng đào tạo VLU chưa khai báo CLO thủ công
export const VLU_DIRECT_SKILL_RULES = [
  { pattern: /\b(anh van|tieng anh|english)\b/, skills: [{ id: 'ONET_eng01', level: 2 }] },
  { pattern: /\b(cong dan toan cau|ky nang mem|giao tiep|thuyet trinh)\b/, skills: [{ id: 'ONET_2A1B', level: 2 }, { id: 'ONET_2B2C', level: 2 }] },
  { pattern: /\b(co so lap trinh|ky thuat lap trinh|nhap mon cong nghe thong tin)\b/, skills: [{ id: 'IS2020_ALG01', level: 2 }, { id: 'IS2020_FND01', level: 2 }] },
  { pattern: /\b(cau truc du lieu|giai thuat)\b/, skills: [{ id: 'IS2020_ALG01', level: 3 }, { id: 'ONET_2B1A', level: 2 }] },
  { pattern: /\b(lap trinh huong doi tuong)\b/, skills: [{ id: 'ESCO_24a9d801', level: 3 }, { id: 'ESCO_66d2e119', level: 2 }] },
  { pattern: /\b(mang may tinh|dien toan dam may|cloud)\b/, skills: [{ id: 'ESCO_cld01', level: 2 }, { id: 'IS2020_SEC01', level: 2 }] },
  { pattern: /\b(toan roi rac|xac suat thong ke)\b/, skills: [{ id: 'ONET_2C4A', level: 2 }, { id: 'ONET_2B1A', level: 2 }] },
  { pattern: /\b(chuyen doi so|ly thuyet he thong thong tin|he thong thong tin y te)\b/, skills: [{ id: 'IS2020_FND01', level: 3 }, { id: 'IS2020_ERP03', level: 2 }] },
  { pattern: /\b(csdl nang cao|quan tri csdl nang cao|kho du lieu)\b/, skills: [{ id: 'ESCO_sql202', level: 3 }, { id: 'IS2020_DM02', level: 3 }] },
  { pattern: /\b(quan ly du an)\b/, skills: [{ id: 'IS2020_PM04', level: 3 }, { id: 'IS2020_DEV01', level: 2 }] },
  { pattern: /\b(thuong mai dien tu)\b/, skills: [{ id: 'ESCO_92f1a104', level: 2 }, { id: 'ESCO_mkt02', level: 2 }] },
  { pattern: /\b(do an thuc tap|thuc tap doanh nghiep|do an tot nghiep)\b/, skills: [{ id: 'ONET_2B2C', level: 3 }, { id: 'IS2020_DEV01', level: 3 }] },
  { pattern: /\b(phap luat dai cuong|luat kinh doanh)\b/, skills: [{ id: 'ESCO_law01', level: 2 }] }
];

// Từ khóa phân loại miền năng lực (6 trục Radar) khi AI tạo mới kỹ năng từ JD đa ngành
export const DOMAIN_GUESS_RULES = [
  { domain: 'soft_skills', words: ['giao tiep', 'thuyet trinh', 'lam viec nhom', 'tieng anh', 'english', 'ngoai ngu', 'toeic', 'ielts', 'thai do', 'ap luc', 'dam phan'] },
  { domain: 'data_db', words: ['du lieu', 'phan tich', 'thong ke', 'bao cao', 'nghien cuu', 'excel', 'sql', 'bi', 'khao sat', 'tai chinh', 'dong tien', 'video', 'motion'] },
  { domain: 'sys_cloud', words: ['phan mem', 'cong cu', 'he thong', 'misa', 'sap', 'erp', 'photoshop', 'illustrator', 'figma', 'cloud', 'pms', 'ota', 'shopee', 'ga4'] },
  { domain: 'ba_process', words: ['quy trinh', 'van hanh', 'kiem soat', 'thue', 'phap luat', 'hop dong', 'dieu hanh', 'tour', 'khach hang', 'crm', 'ban hang', 'ui', 'ux'] },
  { domain: 'math_analytics', words: ['chien luoc', 'toi uu', 'dinh gia', 'rui ro', 'kiem toan', 'ke hoach', 'bo cuc', 'tham my'] }
];

// Dữ liệu tạo file PDF bảng điểm mẫu chuẩn PDF 1.4 cho 4 khối ngành
export const SAMPLE_TRANSCRIPT_PROFILES = {
  cntt_web: {
    fileName: 'VLU_BangDiem_Mau_KhoaCNTT.pdf',
    facultyHeader: 'TRUONG DAI HOC VAN LANG - KHOA CONG NGHE THONG TIN',
    majorHeader: 'Nganh: Cong nghe thong tin / He thong thong tin',
    title: 'BANG DIEM HOC TAP - KHOA CONG NGHE THONG TIN',
    rows: [
      ['71ITSE30503', 'Lap trinh ung dung Web', 3, '9.5'],
      ['71ITDS30103', 'Cac nen tang phat trien phan mem', 3, '9.0'],
      ['71ITIS30103', 'Co so du lieu', 3, '8.5'],
      ['71ITIS30203', 'He quan tri co so du lieu', 3, '8.2'],
      ['71ISBC30103', 'Nhap mon he thong thong tin', 3, '7.8'],
      ['71ITSE30803', 'Phan tich va thiet ke he thong thong tin', 3, '8.0'],
      ['71ITSE41103', 'Ky thuat lay yeu cau', 3, '6.5'],
      ['71ISDT40703', 'Phan tich du lieu', 3, '7.2']
    ]
  },
  qtkd_mkt: {
    fileName: 'VLU_BangDiem_Mau_KhoaQTKD_Marketing.pdf',
    facultyHeader: 'TRUONG DAI HOC VAN LANG - KHOA QUAN TRI KINH DOANH & MARKETING',
    majorHeader: 'Nganh: Quan tri Kinh doanh & Digital Marketing',
    title: 'BANG DIEM HOC TAP - KHOA QUAN TRI KINH DOANH & MARKETING',
    rows: [
      ['71MKTG30103', 'Marketing can ban va Chien luoc thuong hieu', 3, '9.2'],
      ['71MKTG40203', 'Digital Marketing va Quang cao truc tuyen', 3, '9.5'],
      ['71MKTG30503', 'Nghien cuu thi truong va Hanh vi khach hang', 3, '8.8'],
      ['71BUSI30403', 'Quan tri ban hang Dam phan va CRM', 3, '8.5'],
      ['71ISDT40703', 'Phan tich du lieu kinh doanh', 3, '8.0'],
      ['71ENGL20103', 'Tieng Anh thuong mai quoc te', 3, '8.4']
    ]
  },
  tc_kt: {
    fileName: 'VLU_BangDiem_Mau_KhoaTaiChinh_KeToan.pdf',
    facultyHeader: 'TRUONG DAI HOC VAN LANG - KHOA TAI CHINH NGAN HANG & KE TOAN',
    majorHeader: 'Nganh: Tai chinh Ngan hang & Ke toan Kiem toan',
    title: 'BANG DIEM HOC TAP - KHOA TAI CHINH & KE TOAN',
    rows: [
      ['71ACCT30103', 'Ke toan tai chinh doanh nghiep 1 va 2', 3, '9.4'],
      ['71ACCT40303', 'Thue va Ke toan thue thuc hanh', 3, '9.1'],
      ['71FINA40103', 'Phan tich Tai chinh Doanh nghiep va Dau tu', 3, '8.9'],
      ['71ITMA10104', 'Toan cao cap va ung dung kinh te', 4, '8.3'],
      ['71ENGL20103', 'Tieng Anh tai chinh ngan hang', 3, '8.0']
    ]
  },
  tk_dl: {
    fileName: 'VLU_BangDiem_Mau_ThietKe_DuLich_PR.pdf',
    facultyHeader: 'TRUONG DAI HOC VAN LANG - KHOA THIET KE & TRUYEN THONG DU LICH',
    majorHeader: 'Nganh: Thiet ke Do hoa / Quan he Cong chung & Du lich',
    title: 'BANG DIEM HOC TAP - KHOI SANG TAO, TRUYEN THONG & DU LICH',
    rows: [
      ['71DESI30103', 'Thiet ke Nhan dien Thuong hieu va Nghe thuat Chu', 3, '9.5'],
      ['71DESI40403', 'Thiet ke Giao dien UI UX va Do hoa Dong Motion', 3, '9.2'],
      ['71PRCO40103', 'Quan he Cong chung PR va To chuc Su kien', 3, '8.9'],
      ['71TOUR30203', 'Thiet ke va Dieu hanh Chuong trinh Du lich', 3, '8.4'],
      ['71HOSP30503', 'Quan tri Tien sanh Khach san va Dich vu Luu tru', 3, '8.2'],
      ['71ENGL20103', 'Tieng Anh giao tiep quoc te', 3, '8.6']
    ]
  }
};
