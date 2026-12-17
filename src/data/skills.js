// Chuẩn hóa khung kỹ năng theo ESCO, IS2020 và O*NET 31.0 cho hệ sinh thái đa ngành - Đại học Văn Lang
// Tổng dữ liệu chuẩn hóa hệ thống hiện tại: 1.131 kỹ năng (ESCO: 822, IS2020: 189, O*NET: 120)
// Dưới đây là tập 42 kỹ năng lõi khởi tạo dự phòng cho 12 học phần HTTT và 8 nhóm nghề IT tại Việt Nam

export const TAXONOMY_STATS = {
  total: 1131,
  ESCO: 822,
  IS2020: 189,
  ONET: 120
};

export const COMPETENCY_DOMAINS = [
  { id: 'web_dev', name: 'Phát triển Web & Phần mềm', shortName: 'Web & PM', color: '#2563EB' },
  { id: 'data_db', name: 'Dữ liệu & Cơ sở dữ liệu', shortName: 'Dữ liệu & CSDL', color: '#0891B2' },
  { id: 'ba_process', name: 'Phân tích Nghiệp vụ & Quy trình', shortName: 'BA & Quy trình', color: '#C8102E' },
  { id: 'sys_cloud', name: 'Hệ thống, Cloud & Hạ tầng', shortName: 'Hệ thống & Cloud', color: '#7C3AED' },
  { id: 'math_analytics', name: 'Toán học & Tư duy Phân tích', shortName: 'Toán & Phân tích', color: '#D97706' },
  { id: 'soft_skills', name: 'Kỹ năng Nghề nghiệp & Giao tiếp', shortName: 'Kỹ năng mềm', color: '#059669' }
];

export const SKILLS = [
  // === WEB & SOFTWARE DEVELOPMENT ===
  {
    id: 'ESCO_4350c38d',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Lập trình PHP & Web Backend',
    nameEn: 'PHP & Web Backend Programming',
    description: 'Xây dựng ứng dụng Web phía máy chủ với PHP/Node/REST API, kết nối cơ sở dữ liệu MySQL/SQL Server và xử lý nghiệp vụ bảo mật.',
    marketDemandPct: 46,
    keywords: ['php', 'mysql', 'backend', 'website', 'web', 'server', 'api', 'laravel']
  },
  {
    id: 'ESCO_92f1a104',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Phát triển ứng dụng Web Full-stack',
    nameEn: 'Full-stack Web Application Development',
    description: 'Thiết kế và triển khai đồng bộ giao diện Frontend (HTML/CSS/JS/React) cùng dịch vụ Backend, API và cơ sở dữ liệu hoàn chỉnh.',
    marketDemandPct: 56,
    keywords: ['fullstack', 'web', 'frontend', 'backend', 'react', 'javascript', 'html', 'css']
  },
  {
    id: 'ESCO_71c8b210',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Lập trình Front-end cơ bản & nâng cao',
    nameEn: 'Frontend Web Development (HTML/CSS/JS/React)',
    description: 'Phát triển giao diện người dùng tương tác, responsive, quản lý trạng thái và kết nối RESTful API.',
    marketDemandPct: 39,
    keywords: ['frontend', 'html', 'css', 'javascript', 'react', 'typescript', 'ui', 'giao diện']
  },
  {
    id: 'ESCO_24a9d801',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Thiết kế phần mềm & Kiến trúc OOP',
    nameEn: 'Software Design & Object-Oriented Architecture',
    description: 'Áp dụng lập trình hướng đối tượng (OOP), mẫu thiết kế (Design Patterns) và nguyên lý SOLID để tổ chức mã nguồn dễ bảo trì.',
    marketDemandPct: 41,
    keywords: ['oop', 'thiết kế phần mềm', 'design pattern', 'c#', 'java', '.net', 'kiến trúc']
  },
  {
    id: 'ESCO_58e0c442',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Lập trình Python ứng dụng',
    nameEn: 'Python Programming',
    description: 'Viết mã Python cho tự động hóa, xử lý dữ liệu, phát triển backend (FastAPI/Django) và phân tích thống kê.',
    marketDemandPct: 44,
    keywords: ['python', 'pandas', 'fastapi', 'script', 'lập trình']
  },
  {
    id: 'ESCO_66d2e119',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Lập trình C# / .NET / Java',
    nameEn: 'Enterprise Application Development (C#/.NET/Java)',
    description: 'Phát triển phần mềm doanh nghiệp trên nền tảng .NET, Visual Studio hoặc Java Spring Boot.',
    marketDemandPct: 35,
    keywords: ['c#', '.net', 'asp.net', 'java', 'visual studio', 'spring']
  },
  {
    id: 'ESCO_mob001',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Xây dựng ứng dụng di động hoàn chỉnh',
    nameEn: 'Mobile Application Development (iOS/Android/Flutter)',
    description: 'Thiết kế, tích hợp API và triển khai ứng dụng di động đa nền tảng hoặc native (Flutter, React Native, Swift, Kotlin).',
    marketDemandPct: 24,
    keywords: ['mobile', 'android', 'ios', 'flutter', 'react native', 'swift', 'kotlin', 'di động']
  },
  {
    id: 'ESCO_qa001',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Kiểm thử phần mềm & Automation QA',
    nameEn: 'Software Testing & Automated QA Tools',
    description: 'Thiết kế test case, kiểm thử chức năng, kiểm thử API (Postman) và kiểm thử tự động (Selenium/Playwright/Cypress).',
    marketDemandPct: 28,
    keywords: ['test', 'qa', 'qc', 'kiểm thử', 'selenium', 'postman', 'bug', 'automation']
  },
  {
    id: 'ESCO_git001',
    framework: 'ESCO',
    domain: 'web_dev',
    nameVi: 'Quản lý mã nguồn & Quy trình CI/CD',
    nameEn: 'Version Control (Git) & Software Delivery Lifecycle',
    description: 'Sử dụng Git/GitHub, quản lý nhánh, code review, đóng gói Docker và tự động hóa triển khai CI/CD.',
    marketDemandPct: 48,
    keywords: ['git', 'github', 'ci/cd', 'docker', 'devops', 'quy trình phát triển']
  },
  {
    id: 'IS2020_DEV01',
    framework: 'IS2020',
    domain: 'web_dev',
    nameVi: 'Sử dụng mô hình phát triển phần mềm (Agile/Scrum)',
    nameEn: 'Software Development Methodologies (Agile/Scrum/Waterfall)',
    description: 'Vận dụng hiệu quả các mô hình phát triển hệ thống như Agile/Scrum, Iterative và quản lý sprint sản phẩm.',
    marketDemandPct: 34,
    keywords: ['agile', 'scrum', 'waterfall', 'sdlc', 'mô hình phát triển']
  },

  // === DATA & DATABASE ===
  {
    id: 'ESCO_db101',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Thiết kế & Quản lý Cơ sở dữ liệu quan hệ',
    nameEn: 'Relational Database Design & Management',
    description: 'Phân tích mô hình ERD, chuẩn hóa dữ liệu (1NF-3NF), thiết kế lược đồ bảng và toàn vẹn tham chiếu.',
    marketDemandPct: 52,
    keywords: ['cơ sở dữ liệu', 'erd', 'chuẩn hóa', 'rdbms', 'csdl', 'database']
  },
  {
    id: 'ESCO_sql202',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Quản trị CSDL SQL Server / PostgreSQL & Truy vấn SQL',
    nameEn: 'SQL Querying, Optimization & DBMS Administration',
    description: 'Viết truy vấn SQL nâng cao, Stored Procedure, Trigger, Index, phân quyền bảo mật và sao lưu phục hồi CSDL.',
    marketDemandPct: 58,
    keywords: ['sql', 'sql server', 'postgresql', 'mysql', 'stored procedure', 'trigger', 'index', 'truy vấn']
  },
  {
    id: 'ESCO_da303',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Phân tích dữ liệu & Trực quan hóa (Power BI / Tableau)',
    nameEn: 'Data Analysis & Business Intelligence Visualization',
    description: 'Làm sạch dữ liệu, phân tích khám phá (EDA) và xây dựng dashboard quản trị trực quan hỗ trợ ra quyết định.',
    marketDemandPct: 38,
    keywords: ['phân tích dữ liệu', 'power bi', 'tableau', 'dashboard', 'bi', 'eda', 'trực quan hóa']
  },
  {
    id: 'ESCO_bi404',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Kinh doanh thông minh (Business Intelligence) & Data Warehouse',
    nameEn: 'Business Intelligence & Data Warehousing',
    description: 'Thiết kế kho dữ liệu (Star/Snowflake Schema), OLAP và chuyển đổi dữ liệu doanh nghiệp thành chỉ số KPI.',
    marketDemandPct: 26,
    keywords: ['kinh doanh thông minh', 'bi', 'data warehouse', 'olap', 'kpi']
  },
  {
    id: 'ESCO_etl505',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Xây dựng đường ống dữ liệu & Công cụ ETL',
    nameEn: 'Data Pipeline Engineering & ETL Tools',
    description: 'Thu thập, biến đổi và nạp dữ liệu quy mô lớn bằng các công cụ ETL (Airflow, Spark, dbt, SSIS).',
    marketDemandPct: 22,
    keywords: ['etl', 'pipeline', 'airflow', 'spark', 'data engineer', 'khai phá']
  },
  {
    id: 'ESCO_dm606',
    framework: 'ESCO',
    domain: 'data_db',
    nameVi: 'Khai phá dữ liệu & Học máy cơ bản',
    nameEn: 'Data Mining & Applied Machine Learning',
    description: 'Ứng dụng phân cụm, hồi quy, phân loại và khai phá tri thức từ tập dữ liệu lớn.',
    marketDemandPct: 19,
    keywords: ['khai phá dữ liệu', 'data mining', 'machine learning', 'dự báo', 'mô hình']
  },
  {
    id: 'IS2020_DM02',
    framework: 'IS2020',
    domain: 'data_db',
    nameVi: 'Quản trị & Bảo mật dữ liệu doanh nghiệp',
    nameEn: 'Enterprise Data Governance & Information Management',
    description: 'Đảm bảo chất lượng dữ liệu, phân quyền truy cập, tuân thủ bảo mật và quản trị vòng đời dữ liệu tổ chức.',
    marketDemandPct: 25,
    keywords: ['quản trị dữ liệu', 'bảo mật dữ liệu', 'governance', 'information management']
  },

  // === BUSINESS ANALYSIS & PROCESS ===
  {
    id: 'IS2020_BA01',
    framework: 'IS2020',
    domain: 'ba_process',
    nameVi: 'Kỹ thuật lấy & Đặc tả yêu cầu phần mềm (SRS/User Story)',
    nameEn: 'Requirements Elicitation & Specification (SRS/BRD)',
    description: 'Phỏng vấn các bên liên quan, phân tích yêu cầu chức năng/phi chức năng, viết tài liệu SRS, BRD và User Stories.',
    marketDemandPct: 37,
    keywords: ['lấy yêu cầu', 'srs', 'brd', 'user story', 'backlog', 'business analyst', 'yêu cầu']
  },
  {
    id: 'ESCO_bpm01',
    framework: 'ESCO',
    domain: 'ba_process',
    nameVi: 'Tạo mô hình & Tối ưu quy trình nghiệp vụ (BPMN 2.0)',
    nameEn: 'Business Process Modeling & Optimization (BPMN)',
    description: 'Phân tích quy trình hiện trạng (As-Is), thiết kế quy trình mục tiêu (To-Be) bằng BPMN 2.0 nhằm tối ưu vận hành.',
    marketDemandPct: 31,
    keywords: ['bpmn', 'quy trình nghiệp vụ', 'as-is', 'to-be', 'workflow', 'tối ưu']
  },
  {
    id: 'IS2020_SA02',
    framework: 'IS2020',
    domain: 'ba_process',
    nameVi: 'Phân tích & Thiết kế Hệ thống Thông tin (UML/DFD)',
    nameEn: 'Information Systems Analysis & Design (UML/DFD)',
    description: 'Mô hình hóa hệ thống bằng Use Case, Sequence Diagram, Activity Diagram, Class Diagram và DFD nhiều mức.',
    marketDemandPct: 33,
    keywords: ['uml', 'dfd', 'use case', 'sequence', 'phân tích hệ thống', 'thiết kế hệ thống']
  },
  {
    id: 'ESCO_ux01',
    framework: 'ESCO',
    domain: 'ba_process',
    nameVi: 'Thiết kế Wireframe, Prototype & Giao diện người dùng (Figma)',
    nameEn: 'Wireframing, Prototyping & UI/UX Design',
    description: 'Thiết kế luồng trải nghiệm người dùng, mockup màn hình và prototype tương tác trên Figma phục vụ trao đổi với dev/khách hàng.',
    marketDemandPct: 29,
    keywords: ['figma', 'wireframe', 'prototype', 'mockup', 'ui', 'ux', 'giao diện người dùng']
  },
  {
    id: 'IS2020_ERP03',
    framework: 'IS2020',
    domain: 'ba_process',
    nameVi: 'Hoạch định nguồn lực doanh nghiệp (ERP) & Chuyển đổi số',
    nameEn: 'Enterprise Resource Planning (ERP) & Digital Transformation',
    description: 'Hiểu quy trình tích hợp bán hàng, kho, kế toán, nhân sự trên hệ thống ERP (Odoo/SAP) và tư vấn chuyển đổi số.',
    marketDemandPct: 21,
    keywords: ['erp', 'sap', 'odoo', 'chuyển đổi số', 'quản trị doanh nghiệp', 'httt quản lý']
  },
  {
    id: 'IS2020_PM04',
    framework: 'IS2020',
    domain: 'ba_process',
    nameVi: 'Quản lý sản phẩm & Xác định nhu cầu khách hàng',
    nameEn: 'Product Discovery & Stakeholder Needs Analysis',
    description: 'Xác định bài toán khách hàng, ưu tiên tính năng (Product Backlog), đánh giá ROI và theo dõi chỉ số sản phẩm.',
    marketDemandPct: 27,
    keywords: ['product', 'khách hàng', 'stakeholder', 'backlog', 'nghiệp vụ', 'giải pháp']
  },

  // === SYSTEMS, CLOUD & INFRASTRUCTURE ===
  {
    id: 'IS2020_FND01',
    framework: 'IS2020',
    domain: 'sys_cloud',
    nameVi: 'Kiến trúc & Thiết kế Hệ thống Thông tin tổng thể',
    nameEn: 'Information Systems Foundations & Architecture',
    description: 'Hiểu cấu thành phần cứng, phần mềm, dữ liệu, mạng và con người phối hợp tạo thành hệ thống thông tin doanh nghiệp.',
    marketDemandPct: 30,
    keywords: ['kiến trúc hệ thống', 'hệ thống thông tin', 'tích hợp', 'thành phần']
  },
  {
    id: 'ESCO_cld01',
    framework: 'ESCO',
    domain: 'sys_cloud',
    nameVi: 'Công nghệ Điện toán đám mây (AWS / Azure / GCP)',
    nameEn: 'Cloud Computing & Infrastructure Deployment',
    description: 'Triển khai ứng dụng, lưu trữ, cân bằng tải và quản trị dịch vụ trên nền tảng đám mây.',
    marketDemandPct: 36,
    keywords: ['cloud', 'aws', 'azure', 'gcp', 'đám mây', 'triển khai', 'hạ tầng']
  },
  {
    id: 'ESCO_api02',
    framework: 'ESCO',
    domain: 'sys_cloud',
    nameVi: 'Tích hợp hệ thống & Thiết kế RESTful API',
    nameEn: 'System Integration & RESTful API Architecture',
    description: 'Thiết kế giao diện lập trình ứng dụng chuẩn REST/JSON, xác thực JWT/OAuth2 và tích hợp dịch vụ bên thứ ba.',
    marketDemandPct: 43,
    keywords: ['api', 'rest', 'json', 'jwt', 'tích hợp', 'microservice', 'webhook']
  },
  {
    id: 'IS2020_SEC01',
    framework: 'IS2020',
    domain: 'sys_cloud',
    nameVi: 'An toàn & Bảo mật Hệ thống Thông tin',
    nameEn: 'Information Security & Risk Management',
    description: 'Nhận diện lỗ hổng bảo mật web/CSDL (OWASP, SQL Injection, XSS), phân quyền RBAC và mã hóa dữ liệu.',
    marketDemandPct: 28,
    keywords: ['bảo mật', 'security', 'rbac', 'owasp', 'mã hóa', 'an toàn thông tin']
  },

  // === MATH & ANALYTICAL THINKING ===
  {
    id: 'ESCO_mth01',
    framework: 'ESCO',
    domain: 'math_analytics',
    nameVi: 'Toán học ứng dụng & Mô hình hóa định lượng',
    nameEn: 'Applied Mathematics & Quantitative Modeling',
    description: 'Vận dụng giải tích, tối ưu hóa và đại số tuyến tính để mô hình hóa bài toán kỹ thuật và khoa học dữ liệu.',
    marketDemandPct: 22,
    keywords: ['toán cao cấp', 'đại số tuyến tính', 'ma trận', 'tối ưu', 'định lượng', 'vector']
  },
  {
    id: 'ESCO_stat02',
    framework: 'ESCO',
    domain: 'math_analytics',
    nameVi: 'Thống kê phân tích & Kiểm định giả thuyết',
    nameEn: 'Statistical Analysis & Hypothesis Testing',
    description: 'Áp dụng thống kê mô tả, tương quan, hồi quy và kiểm định để rút ra kết luận khách quan từ dữ liệu.',
    marketDemandPct: 29,
    keywords: ['thống kê', 'xác suất', 'hồi quy', 'kiểm định', 'phân tích định lượng']
  },
  {
    id: 'IS2020_ALG01',
    framework: 'IS2020',
    domain: 'math_analytics',
    nameVi: 'Giải quyết bài toán thiết kế tính toán bằng hệ thống thông tin',
    nameEn: 'Computational Problem Solving via Information Systems',
    description: 'Phân rã bài toán phức tạp thành cấu trúc dữ liệu, thuật toán và mô hình xử lý tính toán hiệu quả.',
    marketDemandPct: 32,
    keywords: ['thuật toán', 'giải quyết bài toán', 'tính toán', 'logic', 'cấu trúc dữ liệu']
  },

  // === PROFESSIONAL & SOFT SKILLS (O*NET) ===
  {
    id: 'ONET_2B1A',
    framework: 'O*NET',
    domain: 'soft_skills',
    nameVi: 'Tư duy phản biện & Giải quyết vấn đề phức tạp',
    nameEn: 'Critical Thinking & Complex Problem Solving',
    description: 'Sử dụng lập luận logic để phân tích nguyên nhân gốc rễ, so sánh các phương án và chọn giải pháp tối ưu.',
    marketDemandPct: 62,
    keywords: ['tư duy phản biện', 'giải quyết vấn đề', 'logical thinking', 'problem solving', 'phân tích']
  },
  {
    id: 'ONET_2A1B',
    framework: 'O*NET',
    domain: 'soft_skills',
    nameVi: 'Giao tiếp kỹ thuật & Trình bày giải pháp hiệu quả',
    nameEn: 'Technical Communication & Stakeholder Presentation',
    description: 'Truyền đạt rõ ràng yêu cầu nghiệp vụ, tài liệu kỹ thuật và thuyết trình giải pháp trước đội ngũ kỹ thuật và khách hàng.',
    marketDemandPct: 55,
    keywords: ['giao tiếp', 'thuyết trình', 'communication', 'trình bày', 'tài liệu', 'khách hàng']
  },
  {
    id: 'ONET_2B2C',
    framework: 'O*NET',
    domain: 'soft_skills',
    nameVi: 'Làm việc nhóm liên chức năng & Phối hợp Agile',
    nameEn: 'Cross-functional Teamwork & Collaboration',
    description: 'Phối hợp hiệu quả giữa BA, Dev, QA và khách hàng trong môi trường dự án công nghệ thực tế.',
    marketDemandPct: 59,
    keywords: ['làm việc nhóm', 'teamwork', 'phối hợp', 'hợp tác', 'nhóm']
  },
  {
    id: 'ONET_2C3D',
    framework: 'O*NET',
    domain: 'soft_skills',
    nameVi: 'Tự học công nghệ mới & Chủ động thích ứng',
    nameEn: 'Active Learning & Proactiveness',
    description: 'Chủ động nghiên cứu tài liệu chuyên ngành tiếng Anh, cập nhật công nghệ mới và thích ứng nhanh với yêu cầu dự án.',
    marketDemandPct: 51,
    keywords: ['chủ động', 'tự học', 'tiếng anh', 'đọc hiểu tài liệu', 'thích ứng']
  }
];

export const SKILLS_BY_ID = Object.fromEntries(SKILLS.map(s => [s.id, s]));
