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
          { code: '71ISDT40403', name: 'Hoạch định nguồn lực doanh nghiệp', credits: 3, grade: 8.5 },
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
          { code: '71ISBC30203', name: 'Phân tích và thiết kế hệ thống', credits: 3, grade: 9.2 },
          { code: '71ISDT40403', name: 'Hoạch định nguồn lực doanh nghiệp', credits: 3, grade: 9.0 },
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
          { code: '71ISBC30203', name: 'Phân tích và thiết kế hệ thống', credits: 3, grade: 8.9 },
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
    majorId: 'cntt_httt',
    major: 'Hệ thống Thông tin',
    majorCode: '7480104',
    block: 'Khối ngành Công nghệ - Kỹ thuật',
    title: 'Giảng viên Chủ nhiệm · Ngành Hệ thống Thông tin',
    faculty: 'Khoa Công nghệ - Kỹ thuật',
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

// Danh sách Giảng viên Chủ nhiệm tiêu biểu (ưu tiên các ngành đã có đề cương học phần mẫu)
const FEATURED_LECTURERS_BY_MAJOR = {
  cntt_httt: {
    id: 'EXP01',
    email: 'mi.ndq@vlu.edu.vn',
    name: 'ThS. Nguyễn Đắc Quỳnh Mi',
    faculty: 'Khoa Công nghệ - Kỹ thuật',
    title: 'Giảng viên Chủ nhiệm · Ngành Hệ thống Thông tin'
  },
  vlu_7340115: {
    id: 'EXP02',
    email: 'gv.marketing@vlu.edu.vn',
    name: 'ThS. Trần Minh Khang'
  },
  qtkd_mkt: {
    id: 'EXP03',
    email: 'gv.qtkd@vlu.edu.vn',
    name: 'TS. Lê Hoàng Phúc'
  },
  vlu_7340301: {
    id: 'EXP04',
    email: 'gv.ketoan@vlu.edu.vn',
    name: 'ThS. Phạm Ngọc Lan'
  },
  tc_kt: {
    id: 'EXP05',
    email: 'gv.tcnh@vlu.edu.vn',
    name: 'TS. Võ Thanh Tùng'
  },
  tk_nt: {
    id: 'EXP06',
    email: 'gv.tkdh@vlu.edu.vn',
    name: 'ThS. Nguyễn Thảo Nguyên'
  },
  dl_tt: {
    id: 'EXP07',
    email: 'gv.dulich@vlu.edu.vn',
    name: 'ThS. Đỗ Gia Bảo'
  },
  vlu_7810201: {
    id: 'EXP08',
    email: 'gv.khachsan@vlu.edu.vn',
    name: 'ThS. Bùi Khánh Linh'
  },
  vlu_7320108: {
    id: 'EXP09',
    email: 'gv.pr@vlu.edu.vn',
    name: 'ThS. Huỳnh Minh Thư'
  }
};

const LECTURER_NAME_POOL = [
  'TS. Nguyễn Hoàng Nam',
  'ThS. Trần Thị Thanh Hương',
  'TS. Lê Minh Quân',
  'ThS. Phạm Thu Hà',
  'TS. Võ Đức Anh',
  'ThS. Đặng Ngọc Mai',
  'TS. Bùi Quang Huy',
  'ThS. Hoàng Mỹ Duyên',
  'TS. Phan Văn Trọng',
  'ThS. Vũ Phương Thảo',
  'TS. Ngô Quốc Khánh',
  'ThS. Đỗ Hải Yến',
  'TS. Lý Anh Tuấn',
  'ThS. Dương Khánh Vân',
  'TS. Trương Minh Trí',
  'ThS. Hồ Bảo Ngọc',
  'TS. Đinh Công Thành',
  'ThS. Mai Phương Anh',
  'TS. Lâm Gia Huy',
  'ThS. Châu Thanh Trúc',
  'TS. Lương Tiến Dũng',
  'ThS. Cao Minh Châu',
  'TS. Tạ Đình Khoa',
  'ThS. Trịnh Thùy Dương',
  'TS. Nguyễn Quốc Thịnh',
  'ThS. Trần Kim Ngân',
  'TS. Lê Anh Kiệt',
  'ThS. Phạm Quỳnh Như',
  'TS. Võ Hoàng Long',
  'ThS. Đặng Thu Trang',
  'TS. Bùi Thế Vinh',
  'ThS. Hoàng Lan Chi',
  'TS. Phan Hữu Nghĩa',
  'ThS. Vũ Ngọc Bích',
  'TS. Ngô Tấn Phát',
  'ThS. Đỗ Cẩm Tú',
  'TS. Lý Minh Đức',
  'ThS. Dương Hoài An',
  'TS. Trương Nhật Minh',
  'ThS. Hồ Thảo Vy',
  'TS. Đinh Xuân Bách',
  'ThS. Mai Tường Vi',
  'TS. Lâm Đức Mạnh',
  'ThS. Châu Diễm Quỳnh',
  'TS. Lương Khắc Hiếu',
  'ThS. Cao Ánh Nguyệt',
  'TS. Tạ Quang Vinh',
  'ThS. Trịnh Mỹ Linh',
  'TS. Nguyễn Thanh Bình',
  'ThS. Trần Bích Ngọc',
  'TS. Lê Trọng Nghĩa',
  'ThS. Phạm Hồng Nhung',
  'TS. Võ Nhật Hào',
  'ThS. Đặng Minh Nguyệt',
  'TS. Bùi Xuân Trường',
  'ThS. Hoàng Tú Quyên',
  'TS. Phan Đình Khôi',
  'ThS. Vũ Hà My',
  'TS. Ngô Bảo Long',
  'ThS. Đỗ Ngọc Ánh'
];

/**
 * Sinh đủ 1 Giảng viên Chủ nhiệm riêng cho mỗi ngành đào tạo trong danh mục VLU (64 ngành -> 64 GVCN)
 */
export function buildMajorLecturers(majors = []) {
  const out = [];
  let seq = 10;
  let poolIdx = 0;

  for (const m of majors) {
    if (!m || !m.id) continue;
    const preset = FEATURED_LECTURERS_BY_MAJOR[m.id];
    const id = preset ? preset.id : `EXP${String(seq++).padStart(2, '0')}`;
    const codeSlug = String(m.majorCode || m.id).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const email = preset ? preset.email : `gv.${codeSlug}@vlu.edu.vn`;
    const name = preset ? preset.name : LECTURER_NAME_POOL[poolIdx++ % LECTURER_NAME_POOL.length];
    const faculty = preset?.faculty || m.faculty || 'Trường Đại học Văn Lang';
    const title = preset?.title || `Giảng viên Chủ nhiệm · Ngành ${m.name}`;

    out.push({
      id,
      email,
      password: '123',
      role: 'expert',
      name,
      majorId: m.id,
      major: m.name,
      majorCode: m.majorCode || '',
      block: m.block || '',
      faculty,
      title,
      status: 'active'
    });
  }

  return out;
}

const STUDENT_NAME_POOL = [
  'Nguyễn Gia Minh',
  'Trần Khánh Vy',
  'Lê Hoàng Anh',
  'Phạm Bảo Trâm',
  'Võ Minh Khôi',
  'Đặng Thảo Nhi',
  'Bùi Tuấn Kiệt',
  'Hoàng Ngọc Hân',
  'Phan Gia Huy',
  'Vũ Phương Linh',
  'Ngô Quốc Đạt',
  'Đỗ Mỹ Anh',
  'Lý Thiên Ân',
  'Dương Quỳnh Anh',
  'Trương Nhật Tân',
  'Hồ Thanh Trúc',
  'Đinh Trọng Nhân',
  'Mai Hải Yến',
  'Lâm Anh Quân',
  'Châu Ngọc Mai',
  'Lương Đức Thịnh',
  'Cao Thảo Nguyên',
  'Tạ Minh Nhật',
  'Trịnh Bảo Ngọc',
  'Nguyễn Phúc Hưng',
  'Trần Như Quỳnh',
  'Lê Quang Vinh',
  'Phạm Thanh Thảo',
  'Võ Gia Bảo',
  'Đặng Kim Ngân',
  'Bùi Hữu Phước',
  'Hoàng Minh Thư',
  'Phan Nhật Minh',
  'Vũ Cẩm Tú',
  'Ngô Tấn Tài',
  'Đỗ Hà My',
  'Lý Chí Thành',
  'Dương Tường Vi',
  'Trương Hoàng Long',
  'Hồ Lan Chi',
  'Đinh Xuân Phúc',
  'Mai Diễm Quỳnh',
  'Lâm Quốc Khánh',
  'Châu Ánh Dương',
  'Lương Tiến Đạt',
  'Cao Mỹ Duyên',
  'Tạ Đình Phong',
  'Trịnh Thu Trang',
  'Nguyễn Khánh Toàn',
  'Trần Ngọc Bích',
  'Lê Đức Mạnh',
  'Phạm Hồng Hạnh',
  'Võ Thanh Bình',
  'Đặng Yến Nhi',
  'Bùi Minh Triết',
  'Hoàng Tú Anh',
  'Phan Gia Lộc',
  'Vũ Thùy Linh',
  'Ngô Hoàng Phúc',
  'Đỗ Phương Thảo',
  'Lý Gia Hưng',
  'Dương Ngọc Ánh',
  'Trương Thanh Sơn',
  'Hồ Kiều Oanh'
];

/**
 * Sinh đủ 1 Sinh viên mẫu cho mỗi ngành đào tạo trong danh mục VLU (bảo đảm 64/64 ngành đều có sinh viên)
 */
export function buildMajorStudents(majors = []) {
  const out = [];
  let seq = 401;
  let poolIdx = 0;

  for (const m of majors) {
    if (!m || !m.id) continue;
    const id = `SV${seq++}`;
    const codeSlug = String(m.majorCode || m.id).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const classTag = String(m.codePrefix || 'VLU').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || 'VLU';
    const numCode = String(m.majorCode || '7000000').replace(/\D/g, '').padEnd(7, '0').slice(0, 7);
    const name = STUDENT_NAME_POOL[poolIdx++ % STUDENT_NAME_POOL.length];

    out.push({
      id,
      email: `sv.${codeSlug}@vanlanguni.vn`,
      password: '123',
      role: 'student',
      name,
      mssv: `23${numCode}${String(poolIdx).padStart(4, '0')}`,
      className: `K29${classTag}01`,
      faculty: m.faculty || 'Trường Đại học Văn Lang',
      majorId: m.id,
      major: m.name,
      majorCode: m.majorCode || '',
      block: m.block || '',
      cohort: 'Khóa 29 (2023 – 2027)',
      profileTag: 'Chưa nộp bảng điểm PDF',
      status: 'active',
      targetRoleId: null,
      transcriptHistory: []
    });
  }

  return out;
}
