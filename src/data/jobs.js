// 8 Nhóm nghề IT tại thị trường Việt Nam tổng hợp từ 397 tin tuyển dụng thực tế (VietJobs: 350, TopDev: 47)
// Kèm chuẩn hồ sơ nghề O*NET / ESCO và tập mẫu JD thực tế đã chuẩn hóa bằng chứng cho hệ thống RAG & Chuyên gia duyệt

export const MARKET_STATS = {
  totalJDs: 397,
  vietjobsCount: 350,
  topdevCount: 47,
  totalJDSkillPairs: 2190,
  standardProfilePairs: 806,
  aiExtractedPairs: 1384,
  jobGroupCount: 8,
  unmatchedMarketSkillsCount: 15
};

export const JOB_ROLES = [
  {
    id: 'web_dev',
    title: 'Lập trình viên Web (Backend / Frontend / Fullstack)',
    shortTitle: 'Lập trình viên Web',
    jdCount: 149,
    sources: { escoOnet: 2, topdev: 18, vietjobs: 129 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '10 – 22 triệu VNĐ',
    description: 'Phát triển, bảo trì và tối ưu hệ thống ứng dụng Web (Frontend, Backend, API, CSDL) phục vụ sản phẩm thương mại điện tử, cổng thông tin và SaaS.',
    requiredSkills: [
      { skillId: 'ESCO_92f1a104', requiredLevel: 2.2, prevalence: 92, essential: true },
      { skillId: 'ESCO_71c8b210', requiredLevel: 2.2, prevalence: 84, essential: true },
      { skillId: 'ESCO_4350c38d', requiredLevel: 2.3, prevalence: 76, essential: true },
      { skillId: 'ESCO_sql202', requiredLevel: 2.0, prevalence: 78, essential: true },
      { skillId: 'ESCO_api02', requiredLevel: 2.0, prevalence: 72, essential: true },
      { skillId: 'ESCO_git001', requiredLevel: 2.0, prevalence: 81, essential: true },
      { skillId: 'ESCO_db101', requiredLevel: 2.0, prevalence: 64, essential: false },
      { skillId: 'IS2020_SEC01', requiredLevel: 1.8, prevalence: 42, essential: false },
      { skillId: 'IS2020_DEV01', requiredLevel: 1.8, prevalence: 48, essential: false },
      { skillId: 'ESCO_cld01', requiredLevel: 1.8, prevalence: 38, essential: false },
      { skillId: 'ONET_2B2C', requiredLevel: 2.0, prevalence: 68, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:TOPDEV_012',
        source: 'TopDev',
        title: 'Fresher Fullstack Web Developer (PHP/React/MySQL)',
        company: 'Công ty TNHH Giải pháp Số Nam Việt (TP.HCM)',
        level: 'Fresher',
        salary: '12 – 18 triệu',
        evidence: 'Thành thạo PHP/Laravel hoặc Node.js, HTML5/CSS3/JS/React, thiết kế RESTful API, truy vấn MySQL/SQL Server tối ưu và sử dụng thành thạo Git trong môi trường Agile.'
      },
      {
        id: 'JD:VIETJOBS_104',
        source: 'VietJobs',
        title: 'Junior Web Backend Developer (API & SQL)',
        company: 'Tập đoàn Thương mại Điện tử Sài Gòn Tech',
        level: 'Junior',
        salary: '15 – 22 triệu',
        evidence: 'Xây dựng hệ thống Backend web bảo mật (phòng chống SQL Injection/XSS), làm việc với cơ sở dữ liệu quan hệ, phân quyền RBAC và triển khai trên Cloud.'
      }
    ]
  },
  {
    id: 'it_ba',
    title: 'Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst)',
    shortTitle: 'IT Business Analyst',
    jdCount: 54,
    sources: { escoOnet: 2, topdev: 11, vietjobs: 41 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '11 – 24 triệu VNĐ',
    description: 'Cầu nối giữa khách hàng/đơn vị nghiệp vụ và đội ngũ kỹ thuật: khảo sát yêu cầu, vẽ quy trình BPMN/UML, viết SRS/User Story, thiết kế prototype Figma và nghiệm thu UAT.',
    requiredSkills: [
      { skillId: 'IS2020_BA01', requiredLevel: 2.4, prevalence: 96, essential: true },
      { skillId: 'ESCO_bpm01', requiredLevel: 2.2, prevalence: 85, essential: true },
      { skillId: 'IS2020_SA02', requiredLevel: 2.2, prevalence: 82, essential: true },
      { skillId: 'ESCO_ux01', requiredLevel: 2.0, prevalence: 74, essential: true },
      { skillId: 'ONET_2A1B', requiredLevel: 2.4, prevalence: 91, essential: true },
      { skillId: 'ONET_2B1A', requiredLevel: 2.2, prevalence: 88, essential: true },
      { skillId: 'ESCO_sql202', requiredLevel: 1.8, prevalence: 61, essential: false },
      { skillId: 'IS2020_ERP03', requiredLevel: 1.8, prevalence: 46, essential: false },
      { skillId: 'IS2020_PM04', requiredLevel: 2.0, prevalence: 68, essential: false },
      { skillId: 'ONET_2B2C', requiredLevel: 2.0, prevalence: 79, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:TOPDEV_031',
        source: 'TopDev',
        title: 'Fresher / Junior IT Business Analyst (Fintech & ERP)',
        company: 'Ngân hàng Số Phương Nam (TP.HCM)',
        level: 'Fresher',
        salary: '13 – 20 triệu',
        evidence: 'Strong logical thinking and problem-solving skills. Thu thập yêu cầu, viết SRS/User Stories, mô hình hóa BPMN 2.0, UML (Use Case, Sequence) và dựng Wireframe Figma.'
      },
      {
        id: 'JD:VIETJOBS_218',
        source: 'VietJobs',
        title: 'Business Analyst – Hệ thống Chuyển đổi số Doanh nghiệp',
        company: 'Công ty Cổ phần Phần mềm Vạn Xuân',
        level: 'Junior',
        salary: '15 – 24 triệu',
        evidence: 'Phân tích Fit-Gap quy trình ERP/CRM, giao tiếp thuyết trình tốt với các bên liên quan, có kiến thức cơ bản về SQL để kiểm tra dữ liệu.'
      }
    ]
  },
  {
    id: 'data_analyst',
    title: 'Chuyên viên Phân tích Dữ liệu (Data Analyst / BI)',
    shortTitle: 'Phân tích Dữ liệu (DA/BI)',
    jdCount: 43,
    sources: { escoOnet: 2, topdev: 6, vietjobs: 35 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '11 – 23 triệu VNĐ',
    description: 'Khai thác, làm sạch, phân tích thống kê dữ liệu kinh doanh bằng SQL & Python, xây dựng Dashboard Power BI/Tableau và đề xuất quyết định dựa trên dữ liệu.',
    requiredSkills: [
      { skillId: 'ESCO_da303', requiredLevel: 2.4, prevalence: 95, essential: true },
      { skillId: 'ESCO_sql202', requiredLevel: 2.4, prevalence: 93, essential: true },
      { skillId: 'ESCO_58e0c442', requiredLevel: 2.2, prevalence: 81, essential: true },
      { skillId: 'ESCO_stat02', requiredLevel: 2.2, prevalence: 79, essential: true },
      { skillId: 'ESCO_bi404', requiredLevel: 2.0, prevalence: 72, essential: true },
      { skillId: 'ESCO_dm606', requiredLevel: 1.8, prevalence: 49, essential: false },
      { skillId: 'ESCO_mth01', requiredLevel: 1.8, prevalence: 53, essential: false },
      { skillId: 'ONET_2B1A', requiredLevel: 2.2, prevalence: 84, essential: false },
      { skillId: 'ONET_2A1B', requiredLevel: 2.0, prevalence: 70, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:VIETJOBS_089',
        source: 'VietJobs',
        title: 'Fresher Data Analyst (SQL, Python, Power BI)',
        company: 'Tập đoàn Bán lẻ Minh Long Retail',
        level: 'Fresher',
        salary: '12 – 18 triệu',
        evidence: 'Thành thạo truy vấn SQL phức tạp, xử lý dữ liệu bằng Python (Pandas), xây dựng báo cáo KPI tự động trên Power BI và phân tích thống kê tìm insight kinh doanh.'
      },
      {
        id: 'JD:TOPDEV_044',
        source: 'TopDev',
        title: 'Business Intelligence Analyst',
        company: 'VinaPay Digital Finance',
        level: 'Junior',
        salary: '16 – 23 triệu',
        evidence: 'Thiết kế mô hình Data Warehouse, trực quan hóa dữ liệu trên Tableau/Power BI và trình bày Data Storytelling trước Ban Giám đốc.'
      }
    ]
  },
  {
    id: 'software_eng',
    title: 'Kỹ sư Phần mềm (Software Engineer)',
    shortTitle: 'Kỹ sư Phần mềm',
    jdCount: 38,
    sources: { escoOnet: 2, topdev: 7, vietjobs: 29 },
    levelTags: ['Fresher', 'Junior'],
    salaryRange: '13 – 26 triệu VNĐ',
    description: 'Thiết kế kiến trúc, phát triển và tối ưu hệ thống phần mềm quy mô doanh nghiệp (.NET, Java, Microservices, API, CSDL và quy trình CI/CD).',
    requiredSkills: [
      { skillId: 'ESCO_24a9d801', requiredLevel: 2.4, prevalence: 92, essential: true },
      { skillId: 'ESCO_66d2e119', requiredLevel: 2.3, prevalence: 84, essential: true },
      { skillId: 'ESCO_api02', requiredLevel: 2.2, prevalence: 87, essential: true },
      { skillId: 'ESCO_git001', requiredLevel: 2.2, prevalence: 89, essential: true },
      { skillId: 'ESCO_sql202', requiredLevel: 2.0, prevalence: 76, essential: true },
      { skillId: 'IS2020_ALG01', requiredLevel: 2.2, prevalence: 71, essential: true },
      { skillId: 'IS2020_DEV01', requiredLevel: 2.0, prevalence: 68, essential: false },
      { skillId: 'ESCO_qa001', requiredLevel: 1.8, prevalence: 55, essential: false },
      { skillId: 'ESCO_cld01', requiredLevel: 2.0, prevalence: 61, essential: false },
      { skillId: 'ONET_2B1A', requiredLevel: 2.0, prevalence: 74, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:TOPDEV_019',
        source: 'TopDev',
        title: 'Junior Software Engineer (.NET / C# / SQL Server)',
        company: 'FPT Software HCM (Khối Enterprise)',
        level: 'Junior',
        salary: '14 – 24 triệu',
        evidence: 'Nắm vững OOP, SOLID, Design Patterns trên C#/.NET, phát triển RESTful API, tối ưu SQL Server, viết Unit Test và làm việc theo mô hình Agile/Scrum.'
      }
    ]
  },
  {
    id: 'qa_tester',
    title: 'Kỹ sư Kiểm thử Phần mềm (QA / QC / Automation Tester)',
    shortTitle: 'Kiểm thử Phần mềm (QA/QC)',
    jdCount: 29,
    sources: { escoOnet: 1, topdev: 2, vietjobs: 26 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '9 – 19 triệu VNĐ',
    description: 'Đảm bảo chất lượng phần mềm thông qua phân tích SRS, thiết kế kịch bản kiểm thử (Test Plan/Test Case), kiểm thử API/SQL và xây dựng script kiểm thử tự động.',
    requiredSkills: [
      { skillId: 'ESCO_qa001', requiredLevel: 2.5, prevalence: 97, essential: true },
      { skillId: 'IS2020_BA01', requiredLevel: 2.0, prevalence: 76, essential: true },
      { skillId: 'ESCO_sql202', requiredLevel: 1.8, prevalence: 69, essential: true },
      { skillId: 'ESCO_api02', requiredLevel: 1.8, prevalence: 65, essential: true },
      { skillId: 'IS2020_DEV01', requiredLevel: 1.8, prevalence: 72, essential: false },
      { skillId: 'IS2020_SEC01', requiredLevel: 1.6, prevalence: 38, essential: false },
      { skillId: 'ONET_2B1A', requiredLevel: 2.0, prevalence: 83, essential: false },
      { skillId: 'ONET_2B2C', requiredLevel: 2.0, prevalence: 79, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:VIETJOBS_302',
        source: 'VietJobs',
        title: 'Fresher Manual & Automation QA Engineer',
        company: 'KMS Technology Vietnam',
        level: 'Fresher',
        salary: '10 – 16 triệu',
        evidence: 'Đọc hiểu tài liệu SRS/User Stories, viết Test Case chi tiết, kiểm thử API qua Postman, truy vấn SQL kiểm tra dữ liệu và làm quen Selenium/Playwright.'
      }
    ]
  },
  {
    id: 'data_eng',
    title: 'Kỹ sư Dữ liệu (Data Engineer)',
    shortTitle: 'Kỹ sư Dữ liệu (DE)',
    jdCount: 23,
    sources: { escoOnet: 1, topdev: 2, vietjobs: 20 },
    levelTags: ['Fresher', 'Junior'],
    salaryRange: '14 – 28 triệu VNĐ',
    description: 'Xây dựng và vận hành đường ống dữ liệu (ETL/ELT), thiết kế Data Warehouse/Data Lake trên Cloud, đảm bảo chất lượng và bảo mật dữ liệu quy mô lớn.',
    requiredSkills: [
      { skillId: 'ESCO_etl505', requiredLevel: 2.4, prevalence: 91, essential: true },
      { skillId: 'ESCO_sql202', requiredLevel: 2.5, prevalence: 96, essential: true },
      { skillId: 'ESCO_58e0c442', requiredLevel: 2.4, prevalence: 91, essential: true },
      { skillId: 'ESCO_db101', requiredLevel: 2.2, prevalence: 83, essential: true },
      { skillId: 'ESCO_cld01', requiredLevel: 2.2, prevalence: 78, essential: true },
      { skillId: 'ESCO_bi404', requiredLevel: 2.0, prevalence: 70, essential: false },
      { skillId: 'IS2020_DM02', requiredLevel: 2.0, prevalence: 65, essential: false },
      { skillId: 'ESCO_git001', requiredLevel: 1.8, prevalence: 61, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:TOPDEV_046',
        source: 'TopDev',
        title: 'Junior Data Engineer (Python, SQL, Airflow, Cloud)',
        company: 'Công ty Công nghệ Dữ liệu Mekong AI',
        level: 'Junior',
        salary: '16 – 26 triệu',
        evidence: 'Xây dựng pipeline ETL bằng Python/SQL/Airflow, tối ưu truy vấn Data Warehouse, triển khai lưu trữ trên AWS/GCP và tuân thủ quản trị bảo mật dữ liệu.'
      }
    ]
  },
  {
    id: 'mobile_dev',
    title: 'Lập trình viên Mobile (iOS / Android / Flutter)',
    shortTitle: 'Lập trình viên Mobile',
    jdCount: 44,
    sources: { escoOnet: 1, topdev: 1, vietjobs: 42 },
    levelTags: ['Intern', 'Fresher', 'Junior'],
    salaryRange: '11 – 23 triệu VNĐ',
    description: 'Phát triển ứng dụng di động đa nền tảng (Flutter, React Native) hoặc native (Kotlin, Swift), tích hợp RESTful API và tối ưu hiệu năng trải nghiệm người dùng.',
    requiredSkills: [
      { skillId: 'ESCO_mob001', requiredLevel: 2.5, prevalence: 98, essential: true },
      { skillId: 'ESCO_24a9d801', requiredLevel: 2.2, prevalence: 80, essential: true },
      { skillId: 'ESCO_api02', requiredLevel: 2.0, prevalence: 84, essential: true },
      { skillId: 'ESCO_ux01', requiredLevel: 2.0, prevalence: 66, essential: true },
      { skillId: 'ESCO_git001', requiredLevel: 2.0, prevalence: 82, essential: true },
      { skillId: 'ESCO_qa001', requiredLevel: 1.6, prevalence: 43, essential: false },
      { skillId: 'IS2020_DEV01', requiredLevel: 1.8, prevalence: 52, essential: false },
      { skillId: 'ONET_2C3D', requiredLevel: 2.0, prevalence: 68, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:VIETJOBS_155',
        source: 'VietJobs',
        title: 'Fresher Flutter / React Native Mobile Developer',
        company: 'AppViet Studio TP.HCM',
        level: 'Fresher',
        salary: '11 – 18 triệu',
        evidence: 'Xây dựng ứng dụng di động hoàn chỉnh đa nền tảng, nắm vững OOP, tích hợp RESTful API, cắt giao diện chuẩn từ Figma và quản lý mã nguồn Git.'
      }
    ]
  },
  {
    id: 'sys_product',
    title: 'Phân tích Hệ thống / Product Owner (SA / PO)',
    shortTitle: 'Phân tích Hệ thống / PO',
    jdCount: 17,
    sources: { escoOnet: 1, topdev: 0, vietjobs: 16 },
    levelTags: ['Fresher', 'Junior'],
    salaryRange: '13 – 25 triệu VNĐ',
    description: 'Thiết kế kiến trúc hệ thống thông tin tổng thể, hoạch định lộ trình sản phẩm số (Product Backlog), tư vấn giải pháp ERP/Chuyển đổi số và điều phối liên phòng ban.',
    requiredSkills: [
      { skillId: 'IS2020_SA02', requiredLevel: 2.4, prevalence: 94, essential: true },
      { skillId: 'IS2020_FND01', requiredLevel: 2.2, prevalence: 88, essential: true },
      { skillId: 'IS2020_PM04', requiredLevel: 2.3, prevalence: 88, essential: true },
      { skillId: 'IS2020_ERP03', requiredLevel: 2.2, prevalence: 76, essential: true },
      { skillId: 'ESCO_bpm01', requiredLevel: 2.0, prevalence: 71, essential: true },
      { skillId: 'IS2020_BA01', requiredLevel: 2.0, prevalence: 82, essential: false },
      { skillId: 'ESCO_db101', requiredLevel: 2.0, prevalence: 65, essential: false },
      { skillId: 'IS2020_SEC01', requiredLevel: 1.8, prevalence: 53, essential: false },
      { skillId: 'ONET_2A1B', requiredLevel: 2.2, prevalence: 88, essential: false },
      { skillId: 'ONET_2B2C', requiredLevel: 2.2, prevalence: 82, essential: false }
    ],
    sampleJDs: [
      {
        id: 'JD:VIETJOBS_368',
        source: 'VietJobs',
        title: 'System Analyst / Junior ERP Implementation Consultant',
        company: 'Công ty Giải pháp Doanh nghiệp Đông Nam Á',
        level: 'Junior',
        salary: '14 – 24 triệu',
        evidence: 'Phân tích thiết kế kiến trúc hệ thống thông tin (DFD, UML, ERD), tư vấn triển khai ERP/Odoo, quản lý Product Backlog và điều phối đội ngũ phát triển.'
      }
    ]
  }
];

// Danh sách các cặp ánh xạ JD -> Kỹ năng để Chuyên gia kiểm duyệt (HITL) nhằm lọc nhiễu tự động (giải quyết hạn chế #3 slide 17)
export const INITIAL_JD_MAPPINGS = [
  {
    id: 'JDM01',
    jdId: 'JD:TOPDEV_031',
    jobRoleId: 'it_ba',
    source: 'TopDev',
    jobTitle: 'Fresher / Junior IT Business Analyst',
    sentence: 'Strong logical thinking and problem-solving skills when analyzing complex business workflows.',
    skillId: 'ONET_2B1A',
    level: 3,
    confidence: 0.91,
    model: 'e5+gemini-flash',
    status: 'approved',
    reason: 'Câu gốc yêu cầu trực tiếp tư duy logic và giải quyết vấn đề phức tạp.'
  },
  {
    id: 'JDM02',
    jdId: 'JD:TOPDEV_012',
    jobRoleId: 'web_dev',
    source: 'TopDev',
    jobTitle: 'Fresher Fullstack Web Developer',
    sentence: 'Có khả năng xây dựng ứng dụng Web bằng PHP/Laravel kết nối MySQL và RESTful API.',
    skillId: 'ESCO_4350c38d',
    level: 3,
    confidence: 0.94,
    model: 'e5+gemini-flash',
    status: 'approved',
    reason: 'Yêu cầu trực tiếp lập trình PHP Backend và kết nối cơ sở dữ liệu MySQL.'
  },
  {
    id: 'JDM03',
    jdId: 'JD:VIETJOBS_104',
    jobRoleId: 'web_dev',
    source: 'VietJobs',
    jobTitle: 'Junior Web Backend Developer',
    sentence: 'Ưu tiên ứng viên biết đóng gói ứng dụng Web responsive hoạt động mượt trên trình duyệt di động.',
    skillId: 'ESCO_mob001',
    level: 2,
    confidence: 0.69,
    model: 'e5-auto',
    status: 'pending',
    reason: 'e5 tự động ghép do có từ khóa "di động" — CẦN CHUYÊN GIA KIỂM TRA (dễ gây nhiễu sang kỹ năng Mobile App).'
  },
  {
    id: 'JDM04',
    jdId: 'JD:VIETJOBS_089',
    jobRoleId: 'data_analyst',
    source: 'VietJobs',
    jobTitle: 'Fresher Data Analyst (SQL, Python, Power BI)',
    sentence: 'Thiết kế Dashboard báo cáo doanh thu định kỳ trên Power BI và viết truy vấn SQL tối ưu.',
    skillId: 'ESCO_da303',
    level: 3,
    confidence: 0.93,
    model: 'e5+gemini-flash',
    status: 'approved',
    reason: 'Khớp trực tiếp kỹ năng phân tích dữ liệu và trực quan hóa trên Power BI.'
  },
  {
    id: 'JDM05',
    jdId: 'JD:TOPDEV_046',
    jobRoleId: 'data_eng',
    source: 'TopDev',
    jobTitle: 'Junior Data Engineer',
    sentence: 'Thiết kế luồng thu thập, biến đổi và nạp dữ liệu tự động bằng Apache Airflow và Python.',
    skillId: 'ESCO_etl505',
    level: 3,
    confidence: 0.89,
    model: 'e5+gemini-flash',
    status: 'pending',
    reason: 'Apache Airflow kết hợp Python tương ứng trực tiếp xây dựng đường ống ETL.'
  },
  {
    id: 'JDM06',
    jdId: 'JD:VIETJOBS_302',
    jobRoleId: 'qa_tester',
    source: 'VietJobs',
    jobTitle: 'Fresher Manual & Automation QA Engineer',
    sentence: 'Viết kịch bản kiểm thử API với Postman và xây dựng bộ test tự động bằng Playwright/Selenium.',
    skillId: 'ESCO_qa001',
    level: 3,
    confidence: 0.95,
    model: 'e5+gemini-flash',
    status: 'pending',
    reason: 'Yêu cầu cốt lõi về kiểm thử phần mềm và tự động hóa QA.'
  },
  {
    id: 'JDM07',
    jdId: 'JD:VIETJOBS_218',
    jobRoleId: 'it_ba',
    source: 'VietJobs',
    jobTitle: 'Business Analyst – Chuyển đổi số',
    sentence: 'Vẽ sơ đồ quy trình As-Is / To-Be theo chuẩn BPMN 2.0 và viết tài liệu SRS rõ ràng.',
    skillId: 'ESCO_bpm01',
    level: 3,
    confidence: 0.92,
    model: 'e5+gemini-flash',
    status: 'pending',
    reason: 'Khớp trực tiếp chuẩn mô hình hóa quy trình nghiệp vụ BPMN 2.0.'
  },
  {
    id: 'JDM08',
    jdId: 'JD:TOPDEV_019',
    jobRoleId: 'software_eng',
    source: 'TopDev',
    jobTitle: 'Junior Software Engineer (.NET / C#)',
    sentence: 'Áp dụng Clean Architecture, SOLID và Design Patterns để xây dựng dịch vụ chịu tải cao.',
    skillId: 'ESCO_24a9d801',
    level: 3,
    confidence: 0.90,
    model: 'e5+gemini-flash',
    status: 'approved',
    reason: 'Clean Architecture, SOLID và Design Patterns thuộc nhóm thiết kế kiến trúc phần mềm OOP.'
  }
];

// Danh sách các kỹ năng thị trường đòi hỏi cao nhưng CTĐT hiện tại (12 HP mẫu) chưa có học phần chuyên sâu (Thống kê Admin)
export const CURRICULUM_GAP_HIGHLIGHTS = [
  { skillName: 'Xây dựng ứng dụng di động hoàn chỉnh (Flutter / React Native)', jdPct: 24, courseCount: 0, note: 'Đề xuất mở học phần tự chọn Lập trình di động đa nền tảng' },
  { skillName: 'Xây dựng đường ống dữ liệu & Công cụ ETL (Airflow / dbt)', jdPct: 22, courseCount: 0, note: 'Bổ sung chuyên đề Kỹ thuật dữ liệu trong nhóm hướng Dữ liệu' },
  { skillName: 'Docker, Kubernetes & Quy trình CI/CD tự động', jdPct: 31, courseCount: 0, note: 'Tích hợp thực hành Docker & GitHub Actions vào đồ án môn học' },
  { skillName: 'Kiểm thử phần mềm tự động (Playwright / Selenium / Postman)', jdPct: 28, courseCount: 0, note: 'Hiện mới dừng ở Unit Test cơ bản, chưa có HP Kiểm thử chuyên sâu' },
  { skillName: 'Triển khai Điện toán đám mây thực hành (AWS / Azure / GCP)', jdPct: 36, courseCount: 1, note: 'Mới giới thiệu lý thuyết ở Nhập môn HTTT, cần lab triển khai thật' },
  { skillName: 'TypeScript & Framework Frontend hiện đại (React / Next.js)', jdPct: 39, courseCount: 1, note: 'Cập nhật nội dung React/TypeScript song song HTML/CSS/JS thuần' }
];
