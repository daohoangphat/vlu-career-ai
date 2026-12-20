// 8 Nhóm nghề IT ngành Hệ thống Thông tin (mô tả nghề & 3 JD mẫu thật lấy từ jd_HTTT.jsonl; tổng 397 JD thật, chỉ ngành HTTT).
// Lưu ý: requiredSkills và jdCount KHÔNG gõ tay ở đây mà được tính từ dữ liệu thật (ai_service/khung/tinh_yeu_cau_nghe.py)
// và lưu trong database/vlu_career_db.json.

export const MARKET_STATS = {
  totalJDs: 397,
  jobGroupCount: 8,
  note: '397 tin tuyển dụng thật (chỉ ngành HTTT, nguồn TopDev & VietJobs); các ngành khác lấy yêu cầu theo khung chuẩn ESCO/O*NET.'
};

export const JOB_ROLES = [
  {
    "id": "web_dev",
    "majorId": "cntt_httt",
    "title": "Lập trình viên Web (Backend / Frontend / Fullstack)",
    "shortTitle": "Lập trình viên Web",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 2,
      "topdev": 10,
      "vietjobs": 138
    },
    "levelTags": [
      "Intern",
      "Fresher",
      "Junior"
    ],
    "salaryRange": "10 – 22 triệu VNĐ",
    "description": "Phát triển, bảo trì và tối ưu hệ thống ứng dụng Web (Frontend, Backend, API, CSDL) phục vụ sản phẩm thương mại điện tử, cổng thông tin và SaaS.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2145454",
        "source": "TopDev",
        "title": "Hybrid - Full stack– Junior/Mid- English",
        "company": "CAZOODLE",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/hybrid-full-stack-junior-mid-english-cazoodle-2145454",
        "evidence": "- From 2+ years of experience in fullstack or frontend development (junior–mid level). - Good communication skills in English. - Deep knowledge of modern frontend development. - Proficiency in JavaScript/TypeScript and a modern framework (React/Vite/Next.js or similar). - Solid understanding of HTML/CSS, responsive design, component-based architecture, and state management. - Ability to structure and refactor a…"
      },
      {
        "id": "JD:vietjobs_17356",
        "source": "VietJobs",
        "title": "Kỹ sư Frontend cao cấp (React/NextJS)",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "WHAT WE ARE LOOKING FOR: Education: Bachelor’s degree in Information Technology, Computer Science, or related fields. Experience: 3-6 years of experience in frontend development with strong expertise in ReactJS, NextJS, and modern JavaScript. Proficient in state management tools like Redux, Recoil, or similar libraries. Hands-on experience in building responsive, cross-browser-compatible, and accessible web…"
      },
      {
        "id": "JD:topdev_2140149",
        "source": "TopDev",
        "title": "[Vũng Tàu] AI Full Stack Engineer (Agentic AI Platform)",
        "company": "CÔNG TY CỔ PHẦN ĐẦU TƯ PHÁT TRIỂN CÔNG NGHỆ 360",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/vung-tau-ai-full-stack-engineer-agentic-ai-platform-cong-ty-co-phan-dau-tu-phat-trien-cong-nghe-360-2140149",
        "evidence": "Yêu Cầu Chuyên Môn & Kỹ Năng Lập Trình Backend & Database - Backend: Node.js, Python, Golang. - Database: PostgreSQL, MSSQL, MySQL, MongoDB, Redis và các hệ NoSQL. Frontend & UX - Frontend: React.js, Vue.js, TypeScript / JavaScript, HTML5, CSS3. - Có tư duy sản phẩm và cảm quan UI/UX tốt là một lợi thế lớn. DevOps & Cloud - Docker, Kubernetes, CI/CD (GitLab CI / GitHub Actions), Linux, Nginx, Reverse Proxy, Cloud…"
      }
    ]
  },
  {
    "id": "it_ba",
    "majorId": "cntt_httt",
    "title": "Chuyên viên Phân tích Nghiệp vụ (IT Business Analyst)",
    "shortTitle": "IT Business Analyst",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 4,
      "topdev": 11,
      "vietjobs": 31
    },
    "levelTags": [
      "Intern",
      "Fresher",
      "Junior"
    ],
    "salaryRange": "11 – 24 triệu VNĐ",
    "description": "Cầu nối giữa khách hàng/đơn vị nghiệp vụ và đội ngũ kỹ thuật: khảo sát yêu cầu, vẽ quy trình BPMN/UML, viết SRS/User Story, thiết kế prototype Figma và nghiệm thu UAT.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2141050",
        "source": "TopDev",
        "title": "IT Business Analyst / QA Specialist (Biết tiếng Hàn)",
        "company": "DaouKiwoom Innovation",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/it-business-analyst-qa-specialist-biet-tieng-han-daoukiwoom-innovation-2141050",
        "evidence": "- Bachelor Degree in any field - At least 2 years of experience in IT business analysis, software QA, or a related field - TOPIK 5 + certification or equivalent Korean proficiency - Understanding of software development processes and web-based systems - Experience analyzing business requirements and preparing relevant documentation - Experience creating test cases and performing software testing - Ability to…"
      },
      {
        "id": "JD:vietjobs_17453",
        "source": "VietJobs",
        "title": "[Model App] - CVC Phân Tích Nghiệp Vụ",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "- Yêu cầu trình độ: Tài chính, kinh tế, ngân hàng, toán. Ưu tiên ứng viên tốt nghiệp ngành: toán tài chính, toán kinh tế, kinh tế lượng, toán tin; Ưu tiên các ứng viên tốt nghiệp tại nước ngoài hoặc có bằng Thạc sỹ; - Có hiểu biết về tin học văn phòng (MS Word, MS Excel, Outlook, Power Point ...), ưu tiên ứng viên có khả năng sử dụng SQL,VBA, Python, R, SAS,...); - Kinh nghiệm: Xây dựng và triển khai vận hành mô…"
      },
      {
        "id": "JD:topdev_2142428",
        "source": "TopDev",
        "title": "Business Analyst",
        "company": "FPT IS",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/business-analyst-fpt-is-2142428",
        "evidence": "- Tốt nghiệp Đại học chuyên ngành CNTT, Hệ thống thông tin hoặc các ngành liên quan. - Có từ 2+ năm kinh nghiệm ở vị trí Business Analyst hoặc các vị trí phân tích nghiệp vụ tương đương. - Có kinh nghiệm BA trong các dự án ERP, CRM, Banking, Insurance, Healthcare, Government, Loyalty/Digital Solutions hoặc các hệ thống doanh nghiệp quy mô lớn. - Có khả năng sử dụng các công cụ hỗ trợ phân tích và quản lý yêu cầu như…"
      }
    ]
  },
  {
    "id": "data_analyst",
    "majorId": "cntt_httt",
    "title": "Chuyên viên Phân tích Dữ liệu (Data Analyst / BI)",
    "shortTitle": "Phân tích Dữ liệu (DA/BI)",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 2,
      "topdev": 6,
      "vietjobs": 40
    },
    "levelTags": [
      "Intern",
      "Fresher",
      "Junior"
    ],
    "salaryRange": "11 – 23 triệu VNĐ",
    "description": "Khai thác, làm sạch, phân tích thống kê dữ liệu kinh doanh bằng SQL & Python, xây dựng Dashboard Power BI/Tableau và đề xuất quyết định dựa trên dữ liệu.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2144964",
        "source": "TopDev",
        "title": "Chuyên Gia Phân tích dữ liệu và xây dựng mô hình phát hiện gian lận - Khối Quản trị rủi ro (2026TD453499)",
        "company": "MBBANK",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/chuyen-gia-phan-tich-du-lieu-va-xay-dung-mo-hinh-phat-hien-gian-lan-khoi-quan-tri-rui-ro-2026td453499-mbbank-2144964",
        "evidence": "- Tốt nghiệp đại học các chuyên ngành Kinh tế, Quản trị kinh doanh, Tài chính Ngân hàng, Khoa học dữ liệu, Toán Kinh tế, Toán Tài chính,.... - Có nền tảng kiến thức về Tài chính, Thống kê, Data Mining, Machine Learning; - Có khả năng sử dụng các ngôn ngữ lập trình dùng phân tích dữ nhiệu như Python/SQL/R…; - Có kinh nghiệm làm việc với các hệ thống tài chính kinh doanh của các tổ chức tài chính/tín dụng là một điểm…"
      },
      {
        "id": "JD:vietjobs_1602",
        "source": "VietJobs",
        "title": "Nhân Viên Phân Tích Dữ Liệu AI",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Trình độ học vấn: Tốt nghiệp đại học chuyên ngành: Khoa học dữ liệu, Công nghệ thông tin, Toán – Tin, Thống kê, Kỹ thuật phần mềm hoặc tương đương. Kinh nghiệm: Ít nhất 1–2 năm kinh nghiệm làm việc trong lĩnh vực phân tích dữ liệu hoặc tương tự. Ưu tiên đã từng làm trong startup, công ty công nghệ, fintech, AI... Kỹ năng chuyên môn: Thành thạo Excel nâng cao, Google Sheets. Biết sử dụng SQL để truy xuất dữ liệu từ…"
      },
      {
        "id": "JD:topdev_2144812",
        "source": "TopDev",
        "title": "[PHENIKAA UNI] Giảng viên ngành Phân tích dữ liệu - Khoa công nghệ số liên ngành",
        "company": "TRƯỜNG ĐẠI HỌC PHENIKAA",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/phenikaa-uni-giang-vien-nganh-phan-tich-du-lieu-khoa-cong-nghe-so-lien-nganh-truong-dai-hoc-phenikaa-2144812",
        "evidence": "Về trình độ đào tạo, ngoại ngữ: - Trình độ: Tiến sĩ - Tốt nghiệp đại học loại khá trở lên; - Ngành/khối ngành đào tạo tiến sĩ thuộc các ngành: Quản trị Kinh doanh, Marketing, Bất động sản, Kinh doanh Quốc tế, Kinh doanh thương mại, Thương mại điện tử, Kinh doanh thời trang và dệt may ... - Ngoại ngữ: Tiếng Anh B2 trở lên hoặc tương đương. Ưu tiên: - Ứng viên tốt nghiệp tại các Trường đại học nước ngoài có uy tín; -…"
      }
    ]
  },
  {
    "id": "software_eng",
    "majorId": "cntt_httt",
    "title": "Kỹ sư Phần mềm (Software Engineer)",
    "shortTitle": "Kỹ sư Phần mềm",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 2,
      "topdev": 3,
      "vietjobs": 24
    },
    "levelTags": [
      "Fresher",
      "Junior"
    ],
    "salaryRange": "13 – 26 triệu VNĐ",
    "description": "Thiết kế kiến trúc, phát triển và tối ưu hệ thống phần mềm quy mô doanh nghiệp (.NET, Java, Microservices, API, CSDL và quy trình CI/CD).",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2138248",
        "source": "TopDev",
        "title": "C/C++ Software Developer – Telecom (All Levels)",
        "company": "RemotePeople",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/c-c-software-developer-telecom-all-levels-remotepeople-2138248",
        "evidence": "- Strong C/C++ skills - Embedded / Telecom software experience - Knowledge of 3GPP & LTE Exposure to 4G/5G projects - Experience with Linux, RTOS, DSP or multi-core platforms - Good English communication and global teamwork experience Education: - Degree: Bachelor - Major: Computer Science and Technology; Telecommunication; Electronic Engineering Required: Please submit your CV in English."
      },
      {
        "id": "JD:vietjobs_17467",
        "source": "VietJobs",
        "title": "Kỹ sư phần mềm-phát triển IDE của họ cho RISC-V",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Bachelor’s degree in Computer Science, Software Engineering, or a related field. Proficiency in TypeScript/JavaScript and experience with web-based development. Familiarity with Theia framework or other web-based IDEs is a plus. Knowledge of embedded systems and development (RISC-V or ARM) is a plus. Familiarity with C/C++ and debugging tools (GDB/LLDB) is a plus. Eagerness to learn and a proactive attitude. Focus…"
      },
      {
        "id": "JD:vietjobs_17527",
        "source": "VietJobs",
        "title": "Kỹ sư phần mềm (Chuyên gia AI)",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Must-have: Bachelor's Degree in Computer Science, Engineering, or a related field. 2 years of experience in backend development with Python; proven experience as a Python Developer, with a focus on Fast API, Flask, or Django. Proficiency in Python, OOP, Design Patterns, and RESTful API development. Knowledge of Machine Learning / AI and integration into backend systems. Experience working with SQL Server /…"
      }
    ]
  },
  {
    "id": "qa_tester",
    "majorId": "cntt_httt",
    "title": "Kỹ sư Kiểm thử Phần mềm (QA / QC / Automation Tester)",
    "shortTitle": "Kiểm thử Phần mềm (QA/QC)",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 4,
      "topdev": 5,
      "vietjobs": 62
    },
    "levelTags": [
      "Intern",
      "Fresher",
      "Junior"
    ],
    "salaryRange": "9 – 19 triệu VNĐ",
    "description": "Đảm bảo chất lượng phần mềm thông qua phân tích SRS, thiết kế kịch bản kiểm thử (Test Plan/Test Case), kiểm thử API/SQL và xây dựng script kiểm thử tự động.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2136065",
        "source": "TopDev",
        "title": "Chuyên viên cao cấp Kiểm thử",
        "company": "AEON Finance",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/chuyen-vien-cao-cap-kiem-thu-aeon-finance-2136065",
        "evidence": "Bằng cấp: Tốt nghiệp Đại học trở lên chuyên ngành CNTT, Khoa học máy tính… Kinh nghiệm: - Từ 1 - 3 năm kinh nghiệm ở các vị trí tương đương - Ưu tiên: - - Ứng viên có kinh nghiệm làm việc trong các dự án triển khai Core-Banking, LOS, LMS, Debt Collection, Call Center, Tele Sale, Ví điện tử, Cổng thanh toán, hệ thống mobile (iOS, Android)... cho ngân hàng, công ty tài chính, fintech - Ứng viên có chứng chỉ nghề ở các…"
      },
      {
        "id": "JD:vietjobs_17406",
        "source": "VietJobs",
        "title": "Software Test (Tester, QA, ERP)",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "- Tốt nghiệp Đại học trở lên ngành Khoa học máy tính, hệ thống thông tin hoặc các ngành liên quan - Có từ 2 năm kinh nghiệm ở vị trí kiểm thử phần mềm; - Ưu tiên ứng viên có kinh nghiệm làm việc tại các công ty về ngành FMCG; - Ưu tiên biết sử dụng các công cụ AI (Trí tuệ nhân tạo) để tăng hiệu suất công việc - Có kinh nghiệm Selenium hoặc platform tương tự là điểm cộng - Có kinh nghiệm tạo Test Plans, Test Cases…"
      },
      {
        "id": "JD:vietjobs_17431",
        "source": "VietJobs",
        "title": "Người kiểm tra thủ công (QA/QC)",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "• Có ít nhất 3 năm kinh nghiệm trong lĩnh vực kiểm thử phần mềm, đặc biệt tập trung vào tự động hóa kiểm thử. • Có kinh nghiệm rộng rãi với các công cụ và khung tự động hóa kiểm thử. • Thành thạo các ngôn ngữ lập trình như Javascript, Typescript để viết các kịch bản kiểm thử tự động. • Có tư duy sản phẩm mạnh mẽ. • Kỹ năng giải quyết vấn đề xuất sắc và chú ý đến chi tiết. • Khả năng giao tiếp và làm việc nhóm tốt là…"
      }
    ]
  },
  {
    "id": "data_eng",
    "majorId": "cntt_httt",
    "title": "Kỹ sư Dữ liệu (Data Engineer)",
    "shortTitle": "Kỹ sư Dữ liệu (DE)",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 4,
      "topdev": 6,
      "vietjobs": 12
    },
    "levelTags": [
      "Fresher",
      "Junior"
    ],
    "salaryRange": "14 – 28 triệu VNĐ",
    "description": "Xây dựng và vận hành đường ống dữ liệu (ETL/ELT), thiết kế Data Warehouse/Data Lake trên Cloud, đảm bảo chất lượng và bảo mật dữ liệu quy mô lớn.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2142369",
        "source": "TopDev",
        "title": "Data Engineer at DATATYK CO., LTD",
        "company": "Saramin's Client",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/data-engineer-at-datatyk-co-ltd-saramin-s-client-2142369",
        "evidence": "1. Experience - 1 – 2 years of experience in Data Engineering or related roles - Fresh graduates with strong academic projects or internships are welcome 2. Technical Foundation A solid technical foundation is essential for success in data engineering roles. Candidates should demonstrate the following core competencies: - Basic Knowledge - SQL : Familiarity with writing queries, performing joins, and understanding…"
      },
      {
        "id": "JD:vietjobs_17577",
        "source": "VietJobs",
        "title": "Data Engineer",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Tốt nghiệp chuyên ngành Công nghệ thông tin, Hệ thống thông tin, Khoa học máy tính hoặc tương đương. Tối thiểu 3 năm kinh nghiệm vững vàng trong phát triển giải pháp dữ liệu với Oracle/PLSQL và công cụ ETL. Thành thạo Oracle PL/SQL và có hiểu biết sâu về tối ưu hóa truy vấn, thiết kế logic xử lý dữ liệu. Có kinh nghiệm thực tế với ODI và/hoặc Apache Airflow trong việc thiết kế và quản lý pipeline dữ liệu. Có khả…"
      },
      {
        "id": "JD:topdev_2144784",
        "source": "TopDev",
        "title": "Data Engineer/ Senior Data Engineer",
        "company": "CÔNG TY TÀI CHÍNH TÍN DỤNG TIÊU DÙNG TRÁCH NHIỆM HỮU HẠN MỘT THÀNH VIÊN SFINANCE",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/data-engineer-senior-data-engineer-cong-ty-tai-chinh-tin-dung-tieu-dung-trach-nhiem-huu-han-mot-thanh-vien-sfinance-2144784",
        "evidence": "A. Năng lực Kiến thức, Kinh nghiệm 1. Bằng cấp - Tốt nghiệp Cao đẳng trở lên (chuyên ngành CNTT, kỹ thuật máy tính, khoa học máy tính hoặc các chuyên ngành có liên quan) 2. Kinh nghiệm Có kinh nghiệp lập trình dữ liệu, sử dụng được các nền tảng phân tích và công cụ phân tích dữ liệu, am hiểu các hệ quản trị cơ sở dữ liệu - Đối với cấp kỹ sư: yêu cầu dưới 1 năm kinh nghiệm chuyên môn - Đối với cấp kỹ sư cao cấp: Yêu…"
      }
    ]
  },
  {
    "id": "mobile_dev",
    "majorId": "cntt_httt",
    "title": "Lập trình viên Mobile (iOS / Android / Flutter)",
    "shortTitle": "Lập trình viên Mobile",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 3,
      "topdev": 1,
      "vietjobs": 42
    },
    "levelTags": [
      "Intern",
      "Fresher",
      "Junior"
    ],
    "salaryRange": "11 – 23 triệu VNĐ",
    "description": "Phát triển ứng dụng di động đa nền tảng (Flutter, React Native) hoặc native (Kotlin, Swift), tích hợp RESTful API và tối ưu hiệu năng trải nghiệm người dùng.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2141091",
        "source": "TopDev",
        "title": "Full stack Developer (Python + Flutter/ReactJS)",
        "company": "CÔNG TY TNHH ARBIN INSTRUMENTS VIỆT NAM",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/full-stack-developer-python-flutter-reactjs-cong-ty-tnhh-arbin-instruments-viet-nam-2141091",
        "evidence": "Must Have - 3+ years in backend development using Python (Flask / Fast API / Django). - 2+ years in frontend or mobile app development using Flutter or ReactJS. - Strong understanding of REST APIs, database design (MySQL/PostgreSQL/MongoDB), and authentication (JWT/OAuth2). - Experience with Git, Docker, and Agile workflows. - Passion for learning about AI/ML, even if you’re new to it — curiosity matters most!…"
      },
      {
        "id": "JD:vietjobs_17388",
        "source": "VietJobs",
        "title": "Nhà phát triển Android cao cấp (Ứng dụng di động)",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Kĩ năng chuyên môn: Nắm vững kiến thức nền tảng về Android (Activity/Fragment Lifecycle, ViewModel, LiveData, Coroutines, Jetpack Components). Có kiến thức và khả năng áp dụng hiệu quả các pattern kiến trúc như MVVM. Hiểu biết cơ bản về Clean Architecture, thể hiện được trong các dự án thực tế. Tư duy tốt modular hóa và tổ chức code rõ ràng, maintainable. Có kiến thức về JNI và có khả năng tích hợp native code…"
      },
      {
        "id": "JD:vietjobs_17415",
        "source": "VietJobs",
        "title": "Lập Trình Viên Android/IOS",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Có từ 2 năm kinh nghiệm phát triển ứng dụng mobile trên iOS (Swift, Objective-C) và/hoặc Android (Kotlin, Java). Có kinh nghiệm phát triển và tích hợp RESTful API, Web socket, GoogleMapSDK. Sử dụng thành thạo các thư viện của hệ thống, có kinh nghiệm sử dụng SDK/thư viện của bên thứ 3. Am hiểu các nguyên lý cơ bản của Clean code, Convention code, Clean Architecture (MVP, MVVM). Nắm vững kiến thức về cấu trúc dữ liệu…"
      }
    ]
  },
  {
    "id": "sys_product",
    "majorId": "cntt_httt",
    "title": "Phân tích Hệ thống / Product Owner (SA / PO)",
    "shortTitle": "Phân tích Hệ thống / PO",
    "jdCount": 0,
    "requirementSource": "jd_that_HTTT",
    "sources": {
      "escoOnet": 3,
      "topdev": 5,
      "vietjobs": 1
    },
    "levelTags": [
      "Fresher",
      "Junior"
    ],
    "salaryRange": "13 – 25 triệu VNĐ",
    "description": "Thiết kế kiến trúc hệ thống thông tin tổng thể, hoạch định lộ trình sản phẩm số (Product Backlog), tư vấn giải pháp ERP/Chuyển đổi số và điều phối liên phòng ban.",
    "requiredSkills": [],
    "sampleJDs": [
      {
        "id": "JD:topdev_2143441",
        "source": "TopDev",
        "title": "Chuyên gia QLSP (Product owner - Corporate Card) - Hà Nội",
        "company": "Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/chuyen-gia-qlsp-product-owner-corporate-card-ha-noi-ngan-hang-tmcp-viet-nam-thinh-vuong-vpbank-2143441",
        "evidence": "- Trình độ Đại học trở lên, ưu tiên các chuyên ngành quản trị kinh doanh (quản trị doanh nghiệp, khoa học quản lý,...), các ngành kinh tế (kinh doanh quốc tế, tài chính,ngân hàng, kế toán, kiểm toán, bảo hiểm, chứng khoán, đầu tư, định giá tài sản, kinh doanh tiền tệ, luật kinh tế...), các ngành thương mại dịch vụ (marketing, quan hệ công chúng, du lịch, khách sạn,…) - Tối thiểu 3 năm kinh nghiệm trong lĩnh vực tài…"
      },
      {
        "id": "JD:vietjobs_18089",
        "source": "VietJobs",
        "title": "Nhà phân tích hệ thống dữ liệu cao cấp",
        "company": "",
        "level": "",
        "salary": "",
        "url": "https://github.com/VinNLP/VietJobs",
        "evidence": "Đại học hoặc cao hơn liên quan đến 1 trong các ngành kinh tế, tài chính, ngân hàng, hoặc công nghệ thông tin, khoa học máy tính, toán tin ứng dụng. Tối thiểu 5 năm trong lĩnh vực quản lý dữ liệu/báo cáo/phân tích/học máy trong ngành tài chính ngân hàng, bảo hiểm, chứng khoán với kinh nghiệm: Truy vấn, tổ chức, phân tích dữ liệu; Phân tích yêu cầu nghiệp vụ chi tiết, xây dựng từ điển thuật ngữ nghiệp vụ ngân hàng; Tư…"
      },
      {
        "id": "JD:topdev_2144338",
        "source": "TopDev",
        "title": "SME_CG/CVCC Quản lý Sản phẩm (Digital Product Owner)",
        "company": "Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)",
        "level": "",
        "salary": "",
        "url": "https://topdev.vn/detail-jobs/sme-cg-cvcc-quan-ly-san-pham-digital-product-owner-ngan-hang-tmcp-viet-nam-thinh-vuong-vpbank-2144338",
        "evidence": "- Trình độ học vấn: Đại học trở lên, Tài chính, Ngân hàng, Kinh tế, QTKD, Hệ thống thông tin quản lý hoặc liên quan). - Kiến thức, Chuyên môn: Có hiểu biết sâu về sản phẩm tài chính ngân hàng, ngân hàng giao dịch, quản trị thanh khoản, dòng tiền, thanh toán & thu hộ, kênh số DN, API/H2H; am hiểu quy định NHNN liên quan KHDN, thanh toán, ngoại hối cơ bản. - Kinh nghiệm: Tối thiểu 10 năm kinh nghiệm product…"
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
    skillId: 'ESCO_b9f16465',
    level: 3,
    confidence: 0.91,
    model: 'seed',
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
    model: 'seed',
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
    skillId: 'IS2020_MD_5',
    level: 2,
    confidence: 0.69,
    model: 'seed',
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
    skillId: 'ESCO_348b74cd',
    level: 3,
    confidence: 0.93,
    model: 'seed',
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
    skillId: 'ESCO_9d0d89be',
    level: 3,
    confidence: 0.89,
    model: 'seed',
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
    skillId: 'ESCO_ce354460',
    level: 3,
    confidence: 0.95,
    model: 'seed',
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
    skillId: 'ESCO_98301d4a',
    level: 3,
    confidence: 0.92,
    model: 'seed',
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
    skillId: 'ESCO_2b7a79e5',
    level: 3,
    confidence: 0.90,
    model: 'seed',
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
