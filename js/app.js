// 메인 애플리케이션 JavaScript
class TrainingManagementApp {
    constructor() {
        this.currentTab = 'dashboard';
        this.init();
    }

    async init() {
        // 현재 날짜 설정
        this.setCurrentDate();
        
        // 이벤트 리스너 설정
        this.setupEventListeners();
        
        // 초기 데이터 로드
        await this.loadInitialData();
        
        // 대시보드 초기화
        this.initializeDashboard();
    }

    setCurrentDate() {
        const now = new Date();
        const dateStr = now.toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        });
        document.getElementById('currentDate').textContent = dateStr;
    }

    setupEventListeners() {
        // 검색 및 필터 이벤트
        this.setupSearchAndFilters();
        
        // 키보드 단축키
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                this.focusSearch();
            }
        });
    }

    setupSearchAndFilters() {
        // 직원 검색
        const employeeSearch = document.getElementById('employee-search');
        if (employeeSearch) {
            employeeSearch.addEventListener('input', debounce(() => {
                this.filterEmployees();
            }, 300));
        }

        // 교육과정 검색
        const courseSearch = document.getElementById('course-search');
        if (courseSearch) {
            courseSearch.addEventListener('input', debounce(() => {
                this.filterCourses();
            }, 300));
        }

        // 교육이력 검색
        const recordSearch = document.getElementById('record-employee-search');
        if (recordSearch) {
            recordSearch.addEventListener('input', debounce(() => {
                this.filterTrainingRecords();
            }, 300));
        }

        // 필터 이벤트 리스너
        const filters = [
            'employee-department-filter', 'employee-status-filter',
            'course-category-filter', 'course-status-filter',
            'record-course-filter', 'record-status-filter', 'record-period-filter',
            'plan-year-filter', 'plan-quarter-filter', 'plan-department-filter', 'plan-status-filter'
        ];

        filters.forEach(filterId => {
            const element = document.getElementById(filterId);
            if (element) {
                element.addEventListener('change', () => {
                    this.applyFilters();
                });
            }
        });
    }

    async loadInitialData() {
        try {
            // 샘플 데이터 추가
            await this.addSampleData();
        } catch (error) {
            console.error('초기 데이터 로드 실패:', error);
        }
    }

    async addSampleData() {
        // 샘플 직원 데이터 추가
        const sampleEmployees = [
            {
                employee_number: 'EMP001',
                name: '김철수',
                department: '생산부',
                position: '과장',
                hire_date: new Date('2020-01-15').getTime(),
                email: 'kim@company.com',
                phone: '010-1234-5678',
                status: '재직'
            },
            {
                employee_number: 'EMP002',
                name: '이영희',
                department: '품질관리부',
                position: '대리',
                hire_date: new Date('2021-03-10').getTime(),
                email: 'lee@company.com',
                phone: '010-2345-6789',
                status: '재직'
            },
            {
                employee_number: 'EMP003',
                name: '박민수',
                department: '기술개발부',
                position: '사원',
                hire_date: new Date('2022-06-01').getTime(),
                email: 'park@company.com',
                phone: '010-3456-7890',
                status: '재직'
            }
        ];

        // 샘플 교육과정 데이터 추가
        const sampleCourses = [
            {
                course_code: 'SQS001',
                course_name: 'SQS 품질경영시스템 교육',
                category: 'SQS',
                duration_hours: 8,
                instructor: '김품질',
                description: 'SQS 표준에 따른 품질경영시스템의 이해와 실무 적용',
                objectives: '품질경영시스템의 핵심 요소 이해 및 실무 능력 향상',
                target_audience: '전 직원',
                required_renewal: true,
                renewal_period_months: 12,
                status: '활성'
            },
            {
                course_code: 'IATF001',
                course_name: 'IATF 16949 자동차 품질시스템',
                category: 'IATF',
                duration_hours: 16,
                instructor: '이자동차',
                description: 'IATF 16949 자동차 산업 품질시스템 표준 교육',
                objectives: '자동차 산업 품질시스템 요구사항 이해',
                target_audience: '품질관리부, 생산부',
                required_renewal: true,
                renewal_period_months: 24,
                status: '활성'
            },
            {
                course_code: 'SAFE001',
                course_name: '산업안전보건 기초교육',
                category: '산업안전',
                duration_hours: 4,
                instructor: '박안전',
                description: '산업안전보건법에 따른 기초 안전교육',
                objectives: '안전사고 예방 및 안전의식 향상',
                target_audience: '신입사원, 전 직원',
                required_renewal: true,
                renewal_period_months: 6,
                status: '활성'
            }
        ];

        try {
            // 기존 데이터 확인 후 샘플 데이터 추가
            const existingEmployees = await this.fetchData('employees');
            if (existingEmployees.data.length === 0) {
                await this.addMultipleRecords('employees', sampleEmployees);
            }

            const existingCourses = await this.fetchData('courses');
            if (existingCourses.data.length === 0) {
                await this.addMultipleRecords('courses', sampleCourses);
            }
        } catch (error) {
            console.error('샘플 데이터 추가 실패:', error);
        }
    }

    async addMultipleRecords(tableName, records) {
        for (const record of records) {
            try {
                await fetch(`tables/${tableName}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(record)
                });
            } catch (error) {
                console.error(`${tableName} 레코드 추가 실패:`, error);
            }
        }
    }

    focusSearch() {
        const activeTab = this.currentTab;
        let searchElement;
        
        switch (activeTab) {
            case 'employees':
                searchElement = document.getElementById('employee-search');
                break;
            case 'courses':
                searchElement = document.getElementById('course-search');
                break;
            case 'training-records':
                searchElement = document.getElementById('record-employee-search');
                break;
        }
        
        if (searchElement) {
            searchElement.focus();
        }
    }

    async fetchData(tableName, params = {}) {
        const queryParams = new URLSearchParams(params).toString();
        const url = `tables/${tableName}${queryParams ? '?' + queryParams : ''}`;
        
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return await response.json();
        } catch (error) {
            console.error(`데이터 조회 실패 (${tableName}):`, error);
            return { data: [], total: 0 };
        }
    }

    async createRecord(tableName, data) {
        try {
            const response = await fetch(`tables/${tableName}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error(`데이터 생성 실패 (${tableName}):`, error);
            throw error;
        }
    }

    async updateRecord(tableName, recordId, data) {
        try {
            const response = await fetch(`tables/${tableName}/${recordId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            console.error(`데이터 수정 실패 (${tableName}):`, error);
            throw error;
        }
    }

    async deleteRecord(tableName, recordId) {
        try {
            const response = await fetch(`tables/${tableName}/${recordId}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            return true;
        } catch (error) {
            console.error(`데이터 삭제 실패 (${tableName}):`, error);
            throw error;
        }
    }

    initializeDashboard() {
        // 대시보드 초기화는 dashboard.js에서 처리
        if (typeof window.dashboardManager !== 'undefined') {
            window.dashboardManager.init();
        }
    }

    async applyFilters() {
        switch (this.currentTab) {
            case 'employees':
                await this.filterEmployees();
                break;
            case 'courses':
                await this.filterCourses();
                break;
            case 'training-records':
                await this.filterTrainingRecords();
                break;
            case 'training-plans':
                await this.filterTrainingPlans();
                break;
        }
    }

    async filterEmployees() {
        if (typeof window.employeeManager !== 'undefined') {
            await window.employeeManager.loadEmployees();
        }
    }

    async filterCourses() {
        if (typeof window.courseManager !== 'undefined') {
            await window.courseManager.loadCourses();
        }
    }

    async filterTrainingRecords() {
        if (typeof window.trainingRecordManager !== 'undefined') {
            await window.trainingRecordManager.loadTrainingRecords();
        }
    }

    async filterTrainingPlans() {
        if (typeof window.trainingPlanManager !== 'undefined') {
            await window.trainingPlanManager.loadTrainingPlans();
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
            type === 'success' ? 'bg-green-500' : 
            type === 'error' ? 'bg-red-500' : 
            type === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
        } text-white`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    formatDate(timestamp) {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleDateString('ko-KR');
    }

    formatDateTime(timestamp) {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleString('ko-KR');
    }
}

// 유틸리티 함수들
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showTab(tabName) {
    // 모든 탭 콘텐츠 숨기기
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => content.classList.add('hidden'));
    
    // 모든 탭 버튼 비활성화
    const tabButtons = document.querySelectorAll('[id$="-tab"]');
    tabButtons.forEach(button => {
        button.className = button.className.replace('active-tab', 'inactive-tab');
    });
    
    // 선택된 탭 활성화
    const selectedContent = document.getElementById(`${tabName}-content`);
    const selectedButton = document.getElementById(`${tabName}-tab`);
    
    if (selectedContent) {
        selectedContent.classList.remove('hidden');
    }
    
    if (selectedButton) {
        selectedButton.className = selectedButton.className.replace('inactive-tab', 'active-tab');
    }
    
    // 현재 탭 저장
    if (window.app) {
        window.app.currentTab = tabName;
    }
    
    // 탭별 초기화
    switch (tabName) {
        case 'dashboard':
            if (typeof window.dashboardManager !== 'undefined') {
                window.dashboardManager.refresh();
            }
            break;
        case 'employees':
            if (typeof window.employeeManager !== 'undefined') {
                window.employeeManager.loadEmployees();
            }
            break;
        case 'courses':
            if (typeof window.courseManager !== 'undefined') {
                window.courseManager.loadCourses();
            }
            break;
        case 'training-records':
            if (typeof window.trainingRecordManager !== 'undefined') {
                window.trainingRecordManager.loadTrainingRecords();
            }
            break;
        case 'training-plans':
            if (typeof window.trainingPlanManager !== 'undefined') {
                window.trainingPlanManager.loadTrainingPlans();
            }
            break;
    }
}

// 애플리케이션 초기화
document.addEventListener('DOMContentLoaded', () => {
    window.app = new TrainingManagementApp();
});