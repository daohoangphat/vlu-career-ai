// Tài nguyên học tập & Học phần tự chọn VLU đã được Chuyên gia (Giảng viên) duyệt gắn với từng kỹ năng chuẩn

export const INITIAL_RESOURCES = [
  {
    id: 'RES01',
    skillId: 'ESCO_mob001',
    title: 'Flutter & Dart — Xây dựng ứng dụng di động hoàn chỉnh',
    type: 'Khóa học thực hành',
    provider: 'Google Flutter Docs / VLU CLB CNTT',
    duration: '6 tuần',
    vluElective: '71ITSE41503 · Phát triển ứng dụng di động (Tự chọn HK6)',
    url: 'https://docs.flutter.dev/get-started/codelab',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES02',
    skillId: 'ESCO_92f1a104',
    title: 'Full Stack Open — React, Node.js, REST API & PostgreSQL',
    type: 'Khóa học chuẩn đại học',
    provider: 'University of Helsinki (Miễn phí)',
    duration: '8 tuần',
    vluElective: '71ITSE41203 · Công nghệ Web nâng cao (Tự chọn HK6)',
    url: 'https://fullstackopen.com/en/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES03',
    skillId: 'ESCO_qa001',
    title: 'Kiểm thử phần mềm thực chiến: Test Case, Postman API & Playwright',
    type: 'Tài liệu & Lab thực hành',
    provider: 'Playwright Official + ISTQB Foundation',
    duration: '4 tuần',
    vluElective: '71ITSE40903 · Kiểm thử và đảm bảo chất lượng phần mềm',
    url: 'https://playwright.dev/docs/intro',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES04',
    skillId: 'ESCO_etl505',
    title: 'Data Engineering Zoomcamp — Python, SQL, Airflow & dbt',
    type: 'Dự án thực hành',
    provider: 'DataTalks.Club (Open Source)',
    duration: '6 tuần',
    vluElective: '71ISDT41403 · Kho dữ liệu và Khai phá dữ liệu',
    url: 'https://github.com/DataTalksClub/data-engineering-zoomcamp',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES05',
    skillId: 'ESCO_cld01',
    title: 'AWS Cloud Practitioner & Triển khai Web App với Docker',
    type: 'Chứng chỉ & Lab',
    provider: 'AWS Skill Builder (Miễn phí)',
    duration: '5 tuần',
    vluElective: '71ISDT41603 · Điện toán đám mây ứng dụng',
    url: 'https://explore.skillbuilder.aws/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES06',
    skillId: 'IS2020_BA01',
    title: 'Thực hành viết SRS, User Story & Backlog theo chuẩn BABOK v3',
    type: 'Tài liệu mẫu & Case Study',
    provider: 'IIBA BABOK Guide / Khoa CNTT VLU',
    duration: '4 tuần',
    vluElective: '71ITSE41103 · Kỹ thuật lấy yêu cầu (Ôn tập nâng cao)',
    url: 'https://www.iiba.org/career-resources/a-business-analysis-professionals-foundation-for-success/babok/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES07',
    skillId: 'ESCO_bpm01',
    title: 'Mô hình hóa quy trình nghiệp vụ chuyên sâu với BPMN 2.0 & Camunda',
    type: 'Lab công cụ',
    provider: 'Camunda Academy',
    duration: '3 tuần',
    vluElective: '71ISDT40203 · Quản lý quy trình nghiệp vụ',
    url: 'https://academy.camunda.com/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES08',
    skillId: 'ESCO_da303',
    title: 'Microsoft Power BI Data Analyst (PL-300) & Data Storytelling',
    type: 'Lộ trình chứng chỉ',
    provider: 'Microsoft Learn (Miễn phí)',
    duration: '5 tuần',
    vluElective: '71ISDT40703 · Phân tích dữ liệu',
    url: 'https://learn.microsoft.com/en-us/training/paths/data-analytics-microsoft/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES09',
    skillId: 'ESCO_git001',
    title: 'Git Workflow chuyên nghiệp, GitHub Actions & CI/CD cơ bản',
    type: 'Lab thực hành',
    provider: 'GitHub Skills',
    duration: '2 tuần',
    vluElective: 'Đồ án chuyên ngành HTTT (Thực hành nhóm)',
    url: 'https://skills.github.com/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES10',
    skillId: 'ESCO_ux01',
    title: 'Thiết kế Wireframe & Interactive Prototype chuyên nghiệp trên Figma',
    type: 'Thực hành dự án',
    provider: 'Figma Learn',
    duration: '3 tuần',
    vluElective: '71ITSE31203 · Tương tác người - máy (HCI)',
    url: 'https://help.figma.com/hc/en-us/categories/360002051613',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES11',
    skillId: 'ESCO_api02',
    title: 'Thiết kế RESTful API chuẩn OpenAPI, JWT Auth & FastAPI',
    type: 'Dự án thực hành',
    provider: 'FastAPI Official Tutorial',
    duration: '4 tuần',
    vluElective: '71ITSE41303 · Kiến trúc hướng dịch vụ & API',
    url: 'https://fastapi.tiangolo.com/tutorial/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES12',
    skillId: 'IS2020_DEV01',
    title: 'Scrum Guide & Quản lý Sprint thực chiến với Jira',
    type: 'Tài liệu chuẩn',
    provider: 'Scrum.org & Atlassian University',
    duration: '2 tuần',
    vluElective: '71ISDT41003 · Quản lý dự án CNTT',
    url: 'https://www.atlassian.com/agile/tutorials',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES13',
    skillId: 'ESCO_58e0c442',
    title: 'Python cho Khoa học Dữ liệu: Pandas, NumPy & Scikit-learn',
    type: 'Khóa học tương tác',
    provider: 'Kaggle Learn (Miễn phí)',
    duration: '4 tuần',
    vluElective: '71ISDT40703 · Phân tích dữ liệu',
    url: 'https://www.kaggle.com/learn/pandas',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES14',
    skillId: 'ESCO_sql202',
    title: 'SQL Nâng cao: Window Functions, CTE & Tối ưu Index',
    type: 'Bài tập thực chiến',
    provider: 'PostgreSQL Exercises / SQLBolt',
    duration: '3 tuần',
    vluElective: '71ITIS30203 · Hệ quản trị cơ sở dữ liệu',
    url: 'https://pgexercises.com/',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  },
  {
    id: 'RES15',
    skillId: 'IS2020_ALG01',
    title: 'Cấu trúc dữ liệu, Giải thuật & Giải quyết bài toán hệ thống',
    type: 'Luyện tập tư duy',
    provider: 'NeetCode 75 / VisuAlgo',
    duration: '6 tuần',
    vluElective: '71ITDS20203 · Cấu trúc dữ liệu và giải thuật',
    url: 'https://visualgo.net/en',
    approvedBy: 'ThS. Nguyễn Đắc Quỳnh Mi'
  }
];
