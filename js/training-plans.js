// 교육계획 관리 JavaScript
class TrainingPlanManager {
    constructor() {
        this.trainingPlans = [];
        this.filteredPlans = [];
        this.courses = [];
        this.employees = [];
        this.currentPlan = null;
        this.initializeFilters();
    }

    initializeFilters() {
        // 년도 필터 초기화
        const currentYear = new Date().getFullYear();
        const yearFilter = document.getElementById('plan-year-filter');
        if (yearFilter) {
            for (let year = currentYear - 2; year <= currentYear + 2; year++) {
                const option = document.createElement('option');
                option.value = year;
                option.textContent = year + '년';
                if (year === currentYear) option.selected = true;
                yearFilter.appendChild(option);
            }
        }
    }

    async loadTrainingPlans() {
        try {
            // 필요한 데이터를 병렬로 로드
            const [plansResponse, coursesResponse, employeesResponse] = await Promise.all([
                window.app.fetchData('training_plans', this.getFilterParams()),
                window.app.fetchData('courses'),
                window.app.fetchData('employees')
            ]);

            this.trainingPlans = plansResponse.data || [];
            this.courses = coursesResponse.data || [];
            this.employees = employeesResponse.data || [];
            
            this.filteredPlans = [...this.trainingPlans];
            this.renderTrainingPlanTable();
            this.updateDepartmentFilter();
        } catch (error) {
            console.error('교육계획 목록 로드 실패:', error);
            window.app.showNotification('교육계획 목록을 불러오는데 실패했습니다.', 'error');
        }
    }

    getFilterParams() {
        const year = document.getElementById('plan-year-filter')?.value || '';
        const params = {};
        
        if (year) {
            // 년도 필터링은 클라이언트 사이드에서 처리
        }
        
        return params;
    }

    renderTrainingPlanTable() {
        const tbody = document.getElementById('training-plans-table-body');
        if (!tbody) return;

        // 클라이언트 사이드 필터링
        this.applyClientSideFilters();

        if (this.filteredPlans.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-6 py-4 text-center text-gray-500">
                        등록된 교육계획이 없습니다.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.filteredPlans.map(plan => {
            const course = this.courses.find(c => c.id === plan.course_id);
            const achievementRate = this.calculateAchievementRate(plan);
            
            return `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ${plan.year}년 ${plan.quarter}분기
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-900">
                        <div class="font-medium">${course ? course.course_name : '알 수 없음'}</div>
                        <div class="text-xs text-gray-500">${course ? course.course_code : ''}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${plan.target_department}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${plan.actual_participants || 0} / ${plan.planned_participants}명
                        <div class="text-xs text-gray-500">
                            ${window.app.formatDate(plan.planned_date)}
                            ${plan.actual_date ? `→ ${window.app.formatDate(plan.actual_date)}` : ''}
                        </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div class="flex items-center">
                            <div class="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                                <div class="bg-blue-600 h-2 rounded-full" style="width: ${achievementRate}%"></div>
                            </div>
                            <span class="text-xs font-medium">${achievementRate}%</span>
                        </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${this.getStatusBadgeColor(plan.status)}">
                            ${plan.status}
                        </span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button onclick="trainingPlanManager.viewPlan('${plan.id}')" 
                                class="text-blue-600 hover:text-blue-900 mr-3">
                            <i class="fas fa-eye"></i> 보기
                        </button>
                        <button onclick="trainingPlanManager.editPlan('${plan.id}')" 
                                class="text-indigo-600 hover:text-indigo-900 mr-3">
                            <i class="fas fa-edit"></i> 수정
                        </button>
                        <button onclick="trainingPlanManager.deletePlan('${plan.id}')" 
                                class="text-red-600 hover:text-red-900">
                            <i class="fas fa-trash"></i> 삭제
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    applyClientSideFilters() {
        const year = document.getElementById('plan-year-filter')?.value || '';
        const quarter = document.getElementById('plan-quarter-filter')?.value || '';
        const department = document.getElementById('plan-department-filter')?.value || '';
        const status = document.getElementById('plan-status-filter')?.value || '';

        this.filteredPlans = this.trainingPlans.filter(plan => {
            const matchesYear = !year || plan.year.toString() === year;
            const matchesQuarter = !quarter || plan.quarter.toString() === quarter;
            const matchesDepartment = !department || plan.target_department === department;
            const matchesStatus = !status || plan.status === status;
            
            return matchesYear && matchesQuarter && matchesDepartment && matchesStatus;
        });
    }

    calculateAchievementRate(plan) {
        if (!plan.planned_participants || plan.planned_participants === 0) return 0;
        const actualParticipants = plan.actual_participants || 0;
        return Math.round((actualParticipants / plan.planned_participants) * 100);
    }

    getStatusBadgeColor(status) {
        switch (status) {
            case '완료': return 'bg-green-100 text-green-800';
            case '진행중': return 'bg-blue-100 text-blue-800';
            case '계획': return 'bg-gray-100 text-gray-800';
            case '취소': return 'bg-red-100 text-red-800';
            case '연기': return 'bg-yellow-100 text-yellow-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    updateDepartmentFilter() {
        const departmentFilter = document.getElementById('plan-department-filter');
        if (!departmentFilter) return;

        const departments = [...new Set(this.employees.map(emp => emp.department))].sort();
        
        // 기존 옵션 유지하고 새로운 옵션만 추가
        const existingOptions = Array.from(departmentFilter.options).map(option => option.value);
        
        departments.forEach(dept => {
            if (!existingOptions.includes(dept)) {
                const option = document.createElement('option');
                option.value = dept;
                option.textContent = dept;
                departmentFilter.appendChild(option);
            }
        });
    }

    async viewPlan(planId) {
        const plan = this.trainingPlans.find(p => p.id === planId);
        if (!plan) return;

        const course = this.courses.find(c => c.id === plan.course_id);
        const achievementRate = this.calculateAchievementRate(plan);

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="plan-view-modal">
                <div class="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-6">
                            <h3 class="text-2xl font-bold text-gray-900">교육계획 상세정보</h3>
                            <button onclick="trainingPlanManager.closeModal()" class="text-gray-400 hover:text-gray-600 text-xl">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">계획 기간</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${plan.year}년 ${plan.quarter}분기
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육과정</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${course ? course.course_name : '알 수 없음'}
                                        <div class="text-sm text-gray-500">${course ? `${course.course_code} (${course.category})` : ''}</div>
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">대상부서</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${plan.target_department}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">계획 교육일</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${window.app.formatDate(plan.planned_date)}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">실제 교육일</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${plan.actual_date ? window.app.formatDate(plan.actual_date) : '미정'}
                                    </div>
                                </div>
                            </div>
                            
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">계획 인원</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${plan.planned_participants}명</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">실제 인원</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${plan.actual_participants || 0}명</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">달성률</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        <div class="flex items-center">
                                            <div class="flex-1 bg-gray-200 rounded-full h-3 mr-3">
                                                <div class="bg-blue-600 h-3 rounded-full" style="width: ${achievementRate}%"></div>
                                            </div>
                                            <span class="font-medium">${achievementRate}%</span>
                                        </div>
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">예산</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${plan.budget ? plan.budget.toLocaleString() + '원' : '미정'}
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">실제 비용</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${plan.actual_cost ? plan.actual_cost.toLocaleString() + '원' : '미정'}
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mt-6">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">상태</label>
                                <span class="px-3 py-1 inline-flex text-sm font-medium rounded-full ${this.getStatusBadgeColor(plan.status)}">
                                    ${plan.status}
                                </span>
                            </div>
                        </div>
                        
                        ${plan.notes ? `
                            <div class="mt-6">
                                <label class="block text-sm font-medium text-gray-700 mb-2">비고</label>
                                <div class="px-3 py-2 bg-gray-50 border rounded-md min-h-20">
                                    ${plan.notes}
                                </div>
                            </div>
                        ` : ''}
                        
                        <div class="flex justify-end space-x-3 pt-6">
                            <button onclick="trainingPlanManager.editPlan('${plan.id}')"
                                    class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                                수정하기
                            </button>
                            <button onclick="trainingPlanManager.closeModal()"
                                    class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                                닫기
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modal-container').innerHTML = modalHtml;
    }

    async editPlan(planId) {
        const plan = this.trainingPlans.find(p => p.id === planId);
        if (!plan) return;

        this.currentPlan = plan;
        this.openTrainingPlanModal(plan);
    }

    async deletePlan(planId) {
        if (!confirm('정말로 이 교육계획을 삭제하시겠습니까?')) return;

        try {
            await window.app.deleteRecord('training_plans', planId);
            window.app.showNotification('교육계획이 삭제되었습니다.');
            this.loadTrainingPlans();
        } catch (error) {
            console.error('교육계획 삭제 실패:', error);
            window.app.showNotification('교육계획 삭제에 실패했습니다.', 'error');
        }
    }

    openTrainingPlanModal(plan = null) {
        const isEdit = plan !== null;
        const modalTitle = isEdit ? '교육계획 정보 수정' : '새 교육계획 등록';
        const currentYear = new Date().getFullYear();

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="training-plan-modal">
                <div class="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-4">
                            <h3 class="text-lg font-medium text-gray-900">${modalTitle}</h3>
                            <button onclick="trainingPlanManager.closeModal()" class="text-gray-400 hover:text-gray-600">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <form id="training-plan-form" class="space-y-4">
                            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">연도 *</label>
                                    <select id="plan-year" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        ${[currentYear - 1, currentYear, currentYear + 1].map(year => 
                                            `<option value="${year}" ${plan && plan.year === year ? 'selected' : (year === currentYear ? 'selected' : '')}>
                                                ${year}년
                                            </option>`
                                        ).join('')}
                                    </select>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">분기 *</label>
                                    <select id="plan-quarter" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="1" ${plan && plan.quarter === 1 ? 'selected' : ''}>1분기</option>
                                        <option value="2" ${plan && plan.quarter === 2 ? 'selected' : ''}>2분기</option>
                                        <option value="3" ${plan && plan.quarter === 3 ? 'selected' : ''}>3분기</option>
                                        <option value="4" ${plan && plan.quarter === 4 ? 'selected' : ''}>4분기</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">상태 *</label>
                                    <select id="plan-status" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="계획" ${plan && plan.status === '계획' ? 'selected' : ''}>계획</option>
                                        <option value="진행중" ${plan && plan.status === '진행중' ? 'selected' : ''}>진행중</option>
                                        <option value="완료" ${plan && plan.status === '완료' ? 'selected' : ''}>완료</option>
                                        <option value="취소" ${plan && plan.status === '취소' ? 'selected' : ''}>취소</option>
                                        <option value="연기" ${plan && plan.status === '연기' ? 'selected' : ''}>연기</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육과정 *</label>
                                    <select id="plan-course-id" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="">선택하세요</option>
                                        ${this.courses.filter(course => course.status === '활성').map(course => 
                                            `<option value="${course.id}" ${plan && plan.course_id === course.id ? 'selected' : ''}>
                                                ${course.course_name} (${course.course_code})
                                            </option>`
                                        ).join('')}
                                    </select>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">대상부서 *</label>
                                    <input type="text" id="plan-target-department" required
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan ? plan.target_department : ''}"
                                           placeholder="예: 전체, 생산부, 품질관리부 등">
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">계획 인원 *</label>
                                    <input type="number" id="plan-planned-participants" required min="1"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan ? plan.planned_participants : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">실제 인원</label>
                                    <input type="number" id="plan-actual-participants" min="0"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan ? plan.actual_participants || '' : ''}">
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">계획 교육일 *</label>
                                    <input type="date" id="plan-planned-date" required
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan && plan.planned_date ? new Date(plan.planned_date).toISOString().split('T')[0] : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">실제 교육일</label>
                                    <input type="date" id="plan-actual-date"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan && plan.actual_date ? new Date(plan.actual_date).toISOString().split('T')[0] : ''}">
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">예산 (원)</label>
                                    <input type="number" id="plan-budget" min="0"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan ? plan.budget || '' : ''}"
                                           placeholder="0">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">실제 비용 (원)</label>
                                    <input type="number" id="plan-actual-cost" min="0"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${plan ? plan.actual_cost || '' : ''}"
                                           placeholder="0">
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">비고</label>
                                <textarea id="plan-notes" rows="3"
                                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="교육계획에 대한 특이사항이나 추가 정보를 입력하세요">${plan ? plan.notes || '' : ''}</textarea>
                            </div>
                            
                            <div class="flex justify-end space-x-3 pt-4">
                                <button type="button" onclick="trainingPlanManager.closeModal()"
                                        class="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">
                                    취소
                                </button>
                                <button type="submit"
                                        class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                                    ${isEdit ? '수정' : '등록'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('modal-container').innerHTML = modalHtml;

        // 폼 제출 이벤트 리스너
        document.getElementById('training-plan-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTrainingPlan(isEdit);
        });

        // 첫 번째 입력 필드에 포커스
        setTimeout(() => {
            document.getElementById('plan-course-id').focus();
        }, 100);
    }

    async saveTrainingPlan(isEdit) {
        const formData = {
            year: parseInt(document.getElementById('plan-year').value),
            quarter: parseInt(document.getElementById('plan-quarter').value),
            course_id: document.getElementById('plan-course-id').value,
            target_department: document.getElementById('plan-target-department').value,
            planned_participants: parseInt(document.getElementById('plan-planned-participants').value),
            actual_participants: document.getElementById('plan-actual-participants').value ? 
                parseInt(document.getElementById('plan-actual-participants').value) : null,
            planned_date: new Date(document.getElementById('plan-planned-date').value).getTime(),
            actual_date: document.getElementById('plan-actual-date').value ? 
                new Date(document.getElementById('plan-actual-date').value).getTime() : null,
            budget: document.getElementById('plan-budget').value ? 
                parseInt(document.getElementById('plan-budget').value) : null,
            actual_cost: document.getElementById('plan-actual-cost').value ? 
                parseInt(document.getElementById('plan-actual-cost').value) : null,
            status: document.getElementById('plan-status').value,
            notes: document.getElementById('plan-notes').value
        };

        try {
            if (isEdit) {
                await window.app.updateRecord('training_plans', this.currentPlan.id, formData);
                window.app.showNotification('교육계획 정보가 수정되었습니다.');
            } else {
                await window.app.createRecord('training_plans', formData);
                window.app.showNotification('새 교육계획이 등록되었습니다.');
            }

            this.closeModal();
            this.loadTrainingPlans();
        } catch (error) {
            console.error('교육계획 저장 실패:', error);
            window.app.showNotification('교육계획 정보 저장에 실패했습니다.', 'error');
        }
    }

    closeModal() {
        document.getElementById('modal-container').innerHTML = '';
        this.currentPlan = null;
    }

    // 교육계획 데이터 내보내기 (CSV)
    exportToCSV() {
        const headers = ['연도', '분기', '교육과정', '대상부서', '계획인원', '실제인원', '달성률', '계획일', '실제일', '예산', '실제비용', '상태'];
        const csvContent = [
            headers.join(','),
            ...this.filteredPlans.map(plan => {
                const course = this.courses.find(c => c.id === plan.course_id);
                const achievementRate = this.calculateAchievementRate(plan);
                
                return [
                    plan.year,
                    plan.quarter + '분기',
                    course ? course.course_name : '',
                    plan.target_department,
                    plan.planned_participants,
                    plan.actual_participants || '',
                    achievementRate + '%',
                    window.app.formatDate(plan.planned_date),
                    plan.actual_date ? window.app.formatDate(plan.actual_date) : '',
                    plan.budget || '',
                    plan.actual_cost || '',
                    plan.status
                ].join(',');
            })
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `교육계획_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // 분기별 진행률 계산
    calculateQuarterlyProgress() {
        const currentYear = new Date().getFullYear();
        const quarterlyData = {};

        for (let quarter = 1; quarter <= 4; quarter++) {
            const quarterPlans = this.trainingPlans.filter(plan => 
                plan.year === currentYear && plan.quarter === quarter
            );

            const totalPlanned = quarterPlans.reduce((sum, plan) => sum + (plan.planned_participants || 0), 0);
            const totalActual = quarterPlans.reduce((sum, plan) => sum + (plan.actual_participants || 0), 0);
            const completedPlans = quarterPlans.filter(plan => plan.status === '완료').length;

            quarterlyData[quarter] = {
                totalPlans: quarterPlans.length,
                completedPlans,
                totalPlanned,
                totalActual,
                completionRate: quarterPlans.length > 0 ? Math.round((completedPlans / quarterPlans.length) * 100) : 0,
                participationRate: totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0
            };
        }

        return quarterlyData;
    }
}

// 전역 함수들
function openTrainingPlanModal() {
    window.trainingPlanManager.openTrainingPlanModal();
}

// 교육계획 관리자 초기화
window.trainingPlanManager = new TrainingPlanManager();