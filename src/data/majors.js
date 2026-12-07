// Danh mục Khoa & Khối ngành đào tạo toàn Trường Đại học Văn Lang (kèm cấu hình nhãn 6 trục biểu đồ Radar năng lực theo đặc thù từng Khoa).
// Dữ liệu chi tiết học phần, kỹ năng, việc làm, tài nguyên đa ngành được tách riêng tại ./multi_major_seed.js.

export const INITIAL_MAJORS = [
  {
    id: 'cntt_httt',
    faculty: 'Khoa Công nghệ Thông tin',
    name: 'Hệ thống thông tin & Công nghệ thông tin',
    shortName: 'CNTT / HTTT',
    codePrefix: '71IT',
    domainLabels: {
      web_dev: 'Web & Phần mềm',
      data_db: 'Dữ liệu & CSDL',
      ba_process: 'BA & Quy trình',
      sys_cloud: 'Hệ thống & Cloud',
      math_analytics: 'Toán & Phân tích',
      soft_skills: 'Kỹ năng mềm'
    }
  },
  {
    id: 'qtkd_mkt',
    faculty: 'Khoa Quản trị Kinh doanh & Thương mại',
    name: 'Quản trị Kinh doanh & Digital Marketing',
    shortName: 'QTKD & Marketing',
    codePrefix: '71MK',
    domainLabels: {
      web_dev: 'Digital Marketing',
      data_db: 'Nghiên cứu & Dữ liệu TT',
      ba_process: 'Bán hàng & CRM',
      sys_cloud: 'Công cụ Martech & TMĐT',
      math_analytics: 'Chiến lược Kinh doanh',
      soft_skills: 'Giao tiếp & Đàm phán'
    }
  },
  {
    id: 'tc_kt',
    faculty: 'Khoa Tài chính – Ngân hàng & Kế toán',
    name: 'Tài chính – Ngân hàng & Kế toán – Kiểm toán',
    shortName: 'Tài chính & Kế toán',
    codePrefix: '71FI',
    domainLabels: {
      web_dev: 'Kế toán & Báo cáo TC',
      data_db: 'Phân tích Tài chính',
      ba_process: 'Thuế & Kiểm soát nội bộ',
      sys_cloud: 'Phần mềm Kế toán / ERP',
      math_analytics: 'Định giá & Quản trị rủi ro',
      soft_skills: 'Đạo đức nghề & Giao tiếp'
    }
  },
  {
    id: 'dl_tt',
    faculty: 'Khoa Du lịch & Quan hệ Công chúng – Truyền thông',
    name: 'Quản trị Du lịch – Nhà hàng – Khách sạn & PR',
    shortName: 'Du lịch & Truyền thông',
    codePrefix: '71TR',
    domainLabels: {
      web_dev: 'Truyền thông & PR',
      data_db: 'Tổ chức Sự kiện & Media',
      ba_process: 'Điều hành Tour & Lữ hành',
      sys_cloud: 'Quản trị Khách sạn & OTA',
      math_analytics: 'Văn hóa & Trải nghiệm KH',
      soft_skills: 'Ngoại ngữ & Dịch vụ'
    }
  },
  {
    id: 'tk_nt',
    faculty: 'Khoa Thiết kế & Nghệ thuật',
    name: 'Thiết kế Đồ họa & Truyền thông Đa phương tiện',
    shortName: 'Thiết kế & Sáng tạo',
    codePrefix: '71DE',
    domainLabels: {
      web_dev: 'Thiết kế Đồ họa & Nhận diện',
      data_db: 'Motion & Video dựng phim',
      ba_process: 'UI/UX & Sản phẩm số',
      sys_cloud: 'Công cụ Adobe / Figma / 3D',
      math_analytics: 'Thẩm mỹ, Bố cục & Màu sắc',
      soft_skills: 'Thuyết trình Sáng tạo'
    }
  },
  {
    id: 'nn_luat_khac',
    faculty: 'Các Khoa Ngôn ngữ, Luật, Sức khỏe & Kỹ thuật',
    name: 'Ngôn ngữ Anh / Luật Kinh tế / Dược / Kỹ thuật (Đa ngành mở rộng)',
    shortName: 'Đa ngành mở rộng',
    codePrefix: '71VL',
    domainLabels: {
      web_dev: 'Nghiệp vụ Chuyên môn',
      data_db: 'Phân tích & Tra cứu',
      ba_process: 'Quy trình & Pháp chế',
      sys_cloud: 'Công cụ & Công nghệ ngành',
      math_analytics: 'Tư duy Phản biện & Nghiên cứu',
      soft_skills: 'Ngoại ngữ & Giao tiếp'
    }
  }
];

export {
  EXTRA_MAJOR_SKILLS,
  EXTRA_MAJOR_COURSES,
  EXTRA_CLO_MAPPINGS,
  EXTRA_JOB_ROLES,
  EXTRA_RESOURCES,
  EXTRA_DEMO_USERS,
  INITIAL_FEEDBACKS
} from './multi_major_seed.js';
