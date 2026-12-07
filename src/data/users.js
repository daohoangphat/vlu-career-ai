// Dữ liệu tài khoản 3 vai trò (Sinh viên SV101-SV105 giả lập, Chuyên gia/Giảng viên, Quản trị viên)
// Lưu ý: Toàn bộ điểm số sinh viên là dữ liệu giả lập phục vụ kiểm thử hệ thống, không dùng điểm thật.

export const INITIAL_USERS = [
  {
    id: 'SV101',
    email: 'sv101@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Nguyễn Minh Anh',
    mssv: '2374801040101',
    className: 'K29HTTT01',
    faculty: 'Khoa Công nghệ Thông tin',
    major: 'Hệ thống thông tin (Chuyển đổi số)',
    cohort: 'Khóa 29 (2023 – 2027)',
    profileTag: 'Thế mạnh Web / Fullstack',
    status: 'active',
    targetRoleId: 'web_dev',
    transcriptHistory: [
      {
        id: 'TR_101_1',
        fileName: 'GIA_LAP_bang_diem_SV101.csv',
        uploadedAt: '22:12 16/11/2026',
        confirmed: true,
        method: 'CSV',
        rows: [
          { code: '71ITSE30503', name: 'Lập trình ứng dụng Web', credits: 3, grade: 9.5 },
          { code: '71ITDS30103', name: 'Các nền tảng phát triển phần mềm', credits: 3, grade: 9.0 },
          { code: '71ITIS30103', name: 'Cơ sở dữ liệu', credits: 3, grade: 8.5 },
          { code: '71ITIS30203', name: 'Hệ quản trị cơ sở dữ liệu', credits: 3, grade: 8.0 },
          { code: '71ISBC30103', name: 'Nhập môn hệ thống thông tin', credits: 3, grade: 7.5 },
          { code: '71ITSE41103', name: 'Kỹ thuật lấy yêu cầu', credits: 3, grade: 6.5 },
          { code: '71ISDT40203', name: 'Quản lý quy trình nghiệp vụ', credits: 3, grade: 6.0 },
          { code: '71ISDT40703', name: 'Phân tích dữ liệu', credits: 3, grade: 7.0 },
          { code: '71ITMA10104', name: 'Toán cao cấp và ứng dụng', credits: 4, grade: 7.0 },
          { code: '71MATL10053', name: 'Đại số tuyến tính và ứng dụng', credits: 3, grade: 6.5 }
        ]
      }
    ]
  },
  {
    id: 'SV102',
    email: 'sv102@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Trần Quốc Bảo',
    mssv: '2374801040102',
    className: 'K29HTTT01',
    faculty: 'Khoa Công nghệ Thông tin',
    major: 'Hệ thống thông tin (Chuyển đổi số)',
    cohort: 'Khóa 29 (2023 – 2027)',
    profileTag: 'Thế mạnh Data Analyst / BI',
    status: 'active',
    targetRoleId: 'data_analyst',
    transcriptHistory: [
      {
        id: 'TR_102_1',
        fileName: 'GIA_LAP_bang_diem_SV102.csv',
        uploadedAt: '14:05 18/11/2026',
        confirmed: true,
        method: 'CSV',
        rows: [
          { code: '71ISDT40703', name: 'Phân tích dữ liệu', credits: 3, grade: 9.6 },
          { code: '71ITIS30103', name: 'Cơ sở dữ liệu', credits: 3, grade: 9.2 },
          { code: '71ITIS30203', name: 'Hệ quản trị cơ sở dữ liệu', credits: 3, grade: 9.0 },
          { code: '71ITMA10104', name: 'Toán cao cấp và ứng dụng', credits: 4, grade: 8.8 },
          { code: '71MATL10053', name: 'Đại số tuyến tính và ứng dụng', credits: 3, grade: 9.0 },
          { code: '71ISDT40903', name: 'Hệ thống thông tin quản lý và ERP', credits: 3, grade: 8.5 },
          { code: '71ISBC30103', name: 'Nhập môn hệ thống thông tin', credits: 3, grade: 8.0 },
          { code: '71ITSE30503', name: 'Lập trình ứng dụng Web', credits: 3, grade: 6.2 },
          { code: '71ITDS30103', name: 'Các nền tảng phát triển phần mềm', credits: 3, grade: 6.5 },
          { code: '71ITSE41103', name: 'Kỹ thuật lấy yêu cầu', credits: 3, grade: 7.2 }
        ]
      }
    ]
  },
  {
    id: 'SV103',
    email: 'sv103@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Lê Thảo Vy',
    mssv: '2374801040103',
    className: 'K29HTTT02',
    faculty: 'Khoa Công nghệ Thông tin',
    major: 'Hệ thống thông tin (Chuyển đổi số)',
    cohort: 'Khóa 29 (2023 – 2027)',
    profileTag: 'Thế mạnh IT Business Analyst',
    status: 'active',
    targetRoleId: 'it_ba',
    transcriptHistory: [
      {
        id: 'TR_103_1',
        fileName: 'GIA_LAP_bang_diem_SV103.csv',
        uploadedAt: '09:30 19/11/2026',
        confirmed: true,
        method: 'CSV',
        rows: [
          { code: '71ITSE41103', name: 'Kỹ thuật lấy yêu cầu', credits: 3, grade: 9.6 },
          { code: '71ISDT40203', name: 'Quản lý quy trình nghiệp vụ', credits: 3, grade: 9.4 },
          { code: '71ITSE30803', name: 'Phân tích và thiết kế hệ thống thông tin', credits: 3, grade: 9.2 },
          { code: '71ISDT40903', name: 'Hệ thống thông tin quản lý và ERP', credits: 3, grade: 9.0 },
          { code: '71ISBC30103', name: 'Nhập môn hệ thống thông tin', credits: 3, grade: 8.8 },
          { code: '71ITIS30103', name: 'Cơ sở dữ liệu', credits: 3, grade: 8.0 },
          { code: '71ISDT40703', name: 'Phân tích dữ liệu', credits: 3, grade: 7.5 },
          { code: '71ITSE30503', name: 'Lập trình ứng dụng Web', credits: 3, grade: 6.0 },
          { code: '71ITDS30103', name: 'Các nền tảng phát triển phần mềm', credits: 3, grade: 5.8 }
        ]
      }
    ]
  },
  {
    id: 'SV104',
    email: 'sv104@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Phạm Đức Huy',
    mssv: '2374801040104',
    className: 'K29HTTT02',
    faculty: 'Khoa Công nghệ Thông tin',
    major: 'Hệ thống thông tin (Chuyển đổi số)',
    cohort: 'Khóa 29 (2023 – 2027)',
    profileTag: 'Thế mạnh Software Engineer',
    status: 'active',
    targetRoleId: 'software_eng',
    transcriptHistory: [
      {
        id: 'TR_104_1',
        fileName: 'GIA_LAP_bang_diem_SV104.csv',
        uploadedAt: '16:40 19/11/2026',
        confirmed: true,
        method: 'CSV',
        rows: [
          { code: '71ITDS30103', name: 'Các nền tảng phát triển phần mềm', credits: 3, grade: 9.5 },
          { code: '71ITSE30503', name: 'Lập trình ứng dụng Web', credits: 3, grade: 8.8 },
          { code: '71ITSE30803', name: 'Phân tích và thiết kế hệ thống thông tin', credits: 3, grade: 8.9 },
          { code: '71ITIS30103', name: 'Cơ sở dữ liệu', credits: 3, grade: 8.6 },
          { code: '71ITIS30203', name: 'Hệ quản trị cơ sở dữ liệu', credits: 3, grade: 8.8 },
          { code: '71MATL10053', name: 'Đại số tuyến tính và ứng dụng', credits: 3, grade: 8.5 },
          { code: '71ITMA10104', name: 'Toán cao cấp và ứng dụng', credits: 4, grade: 8.2 },
          { code: '71ISBC30103', name: 'Nhập môn hệ thống thông tin', credits: 3, grade: 7.8 }
        ]
      }
    ]
  },
  {
    id: 'SV105',
    email: 'sv105@vanlanguni.vn',
    password: '123',
    role: 'student',
    name: 'Hoàng Gia Hân',
    mssv: '2474801040105',
    className: 'K30HTTT01',
    faculty: 'Khoa Công nghệ Thông tin',
    major: 'Hệ thống thông tin',
    cohort: 'Khóa 30 (2024 – 2028)',
    profileTag: 'Sinh viên năm 2 — Nền tảng',
    status: 'active',
    targetRoleId: 'web_dev',
    transcriptHistory: [
      {
        id: 'TR_105_1',
        fileName: 'GIA_LAP_bang_diem_SV105.csv',
        uploadedAt: '10:15 20/11/2026',
        confirmed: true,
        method: 'Image OCR',
        rows: [
          { code: '71ISBC30103', name: 'Nhập môn hệ thống thông tin', credits: 3, grade: 7.2 },
          { code: '71ITMA10104', name: 'Toán cao cấp và ứng dụng', credits: 4, grade: 6.5 },
          { code: '71MATL10053', name: 'Đại số tuyến tính và ứng dụng', credits: 3, grade: 6.0 },
          { code: '71ITIS30103', name: 'Cơ sở dữ liệu', credits: 3, grade: 6.8 },
          { code: '71ITDS30103', name: 'Các nền tảng phát triển phần mềm', credits: 3, grade: 6.2 }
        ]
      }
    ]
  },
  {
    id: 'EXP01',
    email: 'mi.ndq@vlu.edu.vn',
    password: '123',
    role: 'expert',
    name: 'ThS. Nguyễn Đắc Quỳnh Mi',
    title: 'Giảng viên Hướng dẫn · Khoa CNTT',
    faculty: 'Khoa Công nghệ Thông tin',
    status: 'active'
  },
  {
    id: 'ADM01',
    email: 'admin.cntt@vlu.edu.vn',
    password: '123',
    role: 'admin',
    name: 'Quản trị Hệ thống VLU',
    title: 'Quản trị viên · Trường Công nghệ Văn Lang',
    faculty: 'Khoa Công nghệ Thông tin',
    status: 'active'
  }
];
