// 교육이력 관리 JavaScript
class TrainingRecordManager {
    constructor() {
        this.trainingRecords = [];
        this.filteredRecords = [];
        this.employees = [];
        this.courses = [];
        this.currentRecord = null;
    }

    async loadTrainingRecords() {
        try {
            // 필요한 데이터를 병렬로 로드
            const [recordsResponse, employeesResponse, coursesResponse] = await Promise.all([
                window.app.fetchData('training_records', this.getFilterParams()),
                window.app.fetchData('employees'),
                window.app.fetchData('courses')
            ]);

            this.trainingRecords = recordsResponse.data || [];
            this.employees = employeesResponse.data || [];
            this.courses = coursesResponse.data || [];
            
            this.filteredRecords = [...this.trainingRecords];
            this.renderTrainingRecordTable();
            this.updateCourseFilter();
        } catch (error) {
            console.error('교육이력 목록 로드 실패:', error);
            window.app.showNotification('교육이력 목록을 불러오는데 실패했습니다.', 'error');
        }
    }

    getFilterParams() {
        const searchTerm = document.getElementById('record-employee-search')?.value || '';
        const params = {};
        
        if (searchTerm) {
            params.search = searchTerm;
        }
        
        return params;
    }

    renderTrainingRecordTable() {
        const tbody = document.getElementById('training-records-table-body');
        if (!tbody) return;

        // 클라이언트 사이드 필터링
        this.applyClientSideFilters();

        if (this.filteredRecords.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-6 py-4 text-center text-gray-500">
                        등록된 교육이력이 없습니다.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.filteredRecords.map(record => {
            const employee = this.employees.find(emp => emp.id === record.employee_id);
            const course = this.courses.find(c => c.id === record.course_id);
            
            return `
                <tr class="hover:bg-gray-50">
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        ${employee ? employee.name : '알 수 없음'}
                        <div class="text-xs text-gray-500">${employee ? employee.employee_number : ''}</div>
                    </td>
                    <td class="px-6 py-4 text-sm text-gray-900">
                        <div class="font-medium">${course ? course.course_name : '알 수 없음'}</div>
                        <div class="text-xs text-gray-500">${course ? course.course_code : ''}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${window.app.formatDateTime(record.training_date)}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${this.getStatusBadgeColor(record.status)}">
                            ${record.status}
                        </span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${this.formatScore(record.score, record.pass_score)}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ${record.next_renewal_date ? window.app.formatDate(record.next_renewal_date) : '-'}
                        ${this.isExpiringSoon(record.next_renewal_date) ? '<br><span class="text-xs text-red-500">만료 임박</span>' : ''}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button onclick="trainingRecordManager.viewRecord('${record.id}')" 
                                class="text-blue-600 hover:text-blue-900 mr-3">
                            <i class="fas fa-eye"></i> 보기
                        </button>
                        <button onclick="trainingRecordManager.editRecord('${record.id}')" 
                                class="text-indigo-600 hover:text-indigo-900 mr-3">
                            <i class="fas fa-edit"></i> 수정
                        </button>
                        <button onclick="trainingRecordManager.deleteRecord('${record.id}')" 
                                class="text-red-600 hover:text-red-900">
                            <i class="fas fa-trash"></i> 삭제
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    applyClientSideFilters() {
        const course = document.getElementById('record-course-filter')?.value || '';
        const status = document.getElementById('record-status-filter')?.value || '';
        const period = document.getElementById('record-period-filter')?.value || '';

        this.filteredRecords = this.trainingRecords.filter(record => {
            const matchesCourse = !course || record.course_id === course;
            const matchesStatus = !status || record.status === status;
            const matchesPeriod = this.matchesPeriod(record.training_date, period);
            
            return matchesCourse && matchesStatus && matchesPeriod;
        });
    }

    matchesPeriod(trainingDate, period) {
        if (!period || !trainingDate) return true;

        const now = new Date();
        const recordDate = new Date(trainingDate);

        switch (period) {
            case 'this-month':
                return recordDate.getMonth() === now.getMonth() && 
                       recordDate.getFullYear() === now.getFullYear();
            case 'last-month':
                const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1);
                return recordDate.getMonth() === lastMonth.getMonth() && 
                       recordDate.getFullYear() === lastMonth.getFullYear();
            case 'this-quarter':
                const currentQuarter = Math.floor(now.getMonth() / 3);
                const recordQuarter = Math.floor(recordDate.getMonth() / 3);
                return recordQuarter === currentQuarter && 
                       recordDate.getFullYear() === now.getFullYear();
            case 'this-year':
                return recordDate.getFullYear() === now.getFullYear();
            default:
                return true;
        }
    }

    getStatusBadgeColor(status) {
        switch (status) {
            case '수료': return 'bg-green-100 text-green-800';
            case '출석': return 'bg-blue-100 text-blue-800';
            case '미수료': return 'bg-red-100 text-red-800';
            case '결석': return 'bg-gray-100 text-gray-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    formatScore(score, passScore) {
        if (score === null || score === undefined) return '-';
        
        const scoreText = `${score}점`;
        if (passScore) {
            const passed = score >= passScore;
            return `${scoreText} / ${passScore}점 ${passed ? '(합격)' : '(불합격)'}`;
        }
        return scoreText;
    }

    isExpiringSoon(renewalDate) {
        if (!renewalDate) return false;
        
        const now = new Date();
        const expiry = new Date(renewalDate);
        const monthsUntilExpiry = (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24 * 30);
        
        return monthsUntilExpiry <= 1 && monthsUntilExpiry > 0;
    }

    updateCourseFilter() {
        const courseFilter = document.getElementById('record-course-filter');
        if (!courseFilter) return;

        const activeCourses = this.courses.filter(course => course.status === '활성');
        
        courseFilter.innerHTML = '<option value="">전체</option>';
        activeCourses.forEach(course => {
            courseFilter.innerHTML += `<option value="${course.id}">${course.course_name}</option>`;
        });
    }

    async viewRecord(recordId) {
        const record = this.trainingRecords.find(r => r.id === recordId);
        if (!record) return;

        const employee = this.employees.find(emp => emp.id === record.employee_id);
        const course = this.courses.find(c => c.id === record.course_id);

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="record-view-modal">
                <div class="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-6">
                            <h3 class="text-2xl font-bold text-gray-900">교육이력 상세정보</h3>
                            <button onclick="trainingRecordManager.closeModal()" class="text-gray-400 hover:text-gray-600 text-xl">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">직원정보</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${employee ? `${employee.name} (${employee.employee_number})` : '알 수 없음'}
                                        <div class="text-sm text-gray-500">${employee ? `${employee.department} ${employee.position}` : ''}</div>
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
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육일시</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${window.app.formatDateTime(record.training_date)}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수료일시</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${record.completion_date ? window.app.formatDateTime(record.completion_date) : '-'}
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수료상태</label>
                                    <span class="px-3 py-1 inline-flex text-sm font-medium rounded-full ${this.getStatusBadgeColor(record.status)}">
                                        ${record.status}
                                    </span>
                                </div>
                            </div>
                            
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">점수</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${this.formatScore(record.score, record.pass_score)}
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">강사</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${record.instructor || '-'}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육장소</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${record.location || '-'}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수료증 번호</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${record.certificate_number || '-'}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">다음 갱신일</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${record.next_renewal_date ? window.app.formatDate(record.next_renewal_date) : '-'}
                                        ${this.isExpiringSoon(record.next_renewal_date) ? '<span class="text-red-500 ml-2">(만료 임박)</span>' : ''}
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        ${record.notes ? `
                            <div class="mt-6">
                                <label class="block text-sm font-medium text-gray-700 mb-2">비고</label>
                                <div class="px-3 py-2 bg-gray-50 border rounded-md min-h-20">
                                    ${record.notes}
                                </div>
                            </div>
                        ` : ''}
                        
                        <div class="flex justify-end space-x-3 pt-6">
                            <button onclick="trainingRecordManager.editRecord('${record.id}')"
                                    class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                                수정하기
                            </button>
                            <button onclick="trainingRecordManager.closeModal()"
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

    async editRecord(recordId) {
        const record = this.trainingRecords.find(r => r.id === recordId);
        if (!record) return;

        this.currentRecord = record;
        this.openTrainingRecordModal(record);
    }

    async deleteRecord(recordId) {
        if (!confirm('정말로 이 교육이력을 삭제하시겠습니까?')) return;

        try {
            await window.app.deleteRecord('training_records', recordId);
            window.app.showNotification('교육이력이 삭제되었습니다.');
            this.loadTrainingRecords();
        } catch (error) {
            console.error('교육이력 삭제 실패:', error);
            window.app.showNotification('교육이력 삭제에 실패했습니다.', 'error');
        }
    }

    openTrainingRecordModal(record = null) {
        const isEdit = record !== null;
        const modalTitle = isEdit ? '교육이력 정보 수정' : '새 교육이력 등록';

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="training-record-modal">
                <div class="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-4">
                            <h3 class="text-lg font-medium text-gray-900">${modalTitle}</h3>
                            <button onclick="trainingRecordManager.closeModal()" class="text-gray-400 hover:text-gray-600">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <form id="training-record-form" class="space-y-4">
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">직원 *</label>
                                    <select id="record-employee-id" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="">선택하세요</option>
                                        ${this.employees.filter(emp => emp.status === '재직').map(emp => 
                                            `<option value="${emp.id}" ${record && record.employee_id === emp.id ? 'selected' : ''}>
                                                ${emp.name} (${emp.employee_number})
                                            </option>`
                                        ).join('')}
                                    </select>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육과정 *</label>
                                    <select id="record-course-id" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            onchange="trainingRecordManager.onCourseChange()">
                                        <option value="">선택하세요</option>
                                        ${this.courses.filter(course => course.status === '활성').map(course => 
                                            `<option value="${course.id}" ${record && record.course_id === course.id ? 'selected' : ''}>
                                                ${course.course_name} (${course.course_code})
                                            </option>`
                                        ).join('')}
                                    </select>
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육일시 *</label>
                                    <input type="datetime-local" id="record-training-date" required
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record && record.training_date ? new Date(record.training_date).toISOString().slice(0, 16) : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수료일시</label>
                                    <input type="datetime-local" id="record-completion-date"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record && record.completion_date ? new Date(record.completion_date).toISOString().slice(0, 16) : ''}">
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수료상태 *</label>
                                    <select id="record-status" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="출석" ${record && record.status === '출석' ? 'selected' : ''}>출석</option>
                                        <option value="수료" ${record && record.status === '수료' ? 'selected' : ''}>수료</option>
                                        <option value="미수료" ${record && record.status === '미수료' ? 'selected' : ''}>미수료</option>
                                        <option value="결석" ${record && record.status === '결석' ? 'selected' : ''}>결석</option>
                                    </select>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">점수</label>
                                    <input type="number" id="record-score" min="0" max="100" step="0.1"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record ? record.score || '' : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">합격점수</label>
                                    <input type="number" id="record-pass-score" min="0" max="100" step="0.1"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record ? record.pass_score || '' : ''}">
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">강사명</label>
                                    <input type="text" id="record-instructor"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record ? record.instructor || '' : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육장소</label>
                                    <input type="text" id="record-location"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record ? record.location || '' : ''}">
                                </div>
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수료증 번호</label>
                                    <input type="text" id="record-certificate-number"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record ? record.certificate_number || '' : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">다음 갱신일</label>
                                    <input type="date" id="record-next-renewal-date"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${record && record.next_renewal_date ? new Date(record.next_renewal_date).toISOString().split('T')[0] : ''}">
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">비고</label>
                                <textarea id="record-notes" rows="3"
                                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="특이사항이나 추가 정보를 입력하세요">${record ? record.notes || '' : ''}</textarea>
                            </div>
                            
                            <div class="flex justify-end space-x-3 pt-4">
                                <button type="button" onclick="trainingRecordManager.closeModal()"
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
        document.getElementById('training-record-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveTrainingRecord(isEdit);
        });

        // 초기 코스 정보 설정
        if (record && record.course_id) {
            this.onCourseChange();
        }

        // 첫 번째 입력 필드에 포커스
        setTimeout(() => {
            document.getElementById('record-employee-id').focus();
        }, 100);
    }

    onCourseChange() {
        const courseId = document.getElementById('record-course-id').value;
        const course = this.courses.find(c => c.id === courseId);
        
        if (course) {
            // 강사명 자동 설정
            const instructorField = document.getElementById('record-instructor');
            if (instructorField && !instructorField.value) {
                instructorField.value = course.instructor;
            }
            
            // 재교육이 필요한 경우 다음 갱신일 자동 계산
            if (course.required_renewal && course.renewal_period_months) {
                const renewalField = document.getElementById('record-next-renewal-date');
                if (renewalField && !renewalField.value) {
                    const trainingDate = document.getElementById('record-training-date').value;
                    if (trainingDate) {
                        const nextRenewal = new Date(trainingDate);
                        nextRenewal.setMonth(nextRenewal.getMonth() + course.renewal_period_months);
                        renewalField.value = nextRenewal.toISOString().split('T')[0];
                    }
                }
            }
        }
    }

    async saveTrainingRecord(isEdit) {
        const formData = {
            employee_id: document.getElementById('record-employee-id').value,
            course_id: document.getElementById('record-course-id').value,
            training_date: new Date(document.getElementById('record-training-date').value).getTime(),
            completion_date: document.getElementById('record-completion-date').value ? 
                new Date(document.getElementById('record-completion-date').value).getTime() : null,
            status: document.getElementById('record-status').value,
            score: document.getElementById('record-score').value ? 
                parseFloat(document.getElementById('record-score').value) : null,
            pass_score: document.getElementById('record-pass-score').value ? 
                parseFloat(document.getElementById('record-pass-score').value) : null,
            instructor: document.getElementById('record-instructor').value,
            location: document.getElementById('record-location').value,
            certificate_number: document.getElementById('record-certificate-number').value,
            next_renewal_date: document.getElementById('record-next-renewal-date').value ? 
                new Date(document.getElementById('record-next-renewal-date').value).getTime() : null,
            notes: document.getElementById('record-notes').value
        };

        try {
            if (isEdit) {
                await window.app.updateRecord('training_records', this.currentRecord.id, formData);
                window.app.showNotification('교육이력 정보가 수정되었습니다.');
            } else {
                await window.app.createRecord('training_records', formData);
                window.app.showNotification('새 교육이력이 등록되었습니다.');
            }

            this.closeModal();
            this.loadTrainingRecords();
        } catch (error) {
            console.error('교육이력 저장 실패:', error);
            window.app.showNotification('교육이력 정보 저장에 실패했습니다.', 'error');
        }
    }

    closeModal() {
        document.getElementById('modal-container').innerHTML = '';
        this.currentRecord = null;
    }

    // 교육이력 데이터 내보내기 (CSV)
    exportToCSV() {
        const headers = ['직원명', '직원번호', '교육과정', '교육일시', '수료상태', '점수', '합격점수', '수료증번호', '다음갱신일'];
        const csvContent = [
            headers.join(','),
            ...this.filteredRecords.map(record => {
                const employee = this.employees.find(emp => emp.id === record.employee_id);
                const course = this.courses.find(c => c.id === record.course_id);
                
                return [
                    employee ? employee.name : '',
                    employee ? employee.employee_number : '',
                    course ? course.course_name : '',
                    window.app.formatDateTime(record.training_date),
                    record.status,
                    record.score || '',
                    record.pass_score || '',
                    record.certificate_number || '',
                    record.next_renewal_date ? window.app.formatDate(record.next_renewal_date) : ''
                ].join(',');
            })
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `교육이력_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// 전역 함수들
function openTrainingRecordModal() {
    window.trainingRecordManager.openTrainingRecordModal();
}

// 교육이력 관리자 초기화
window.trainingRecordManager = new TrainingRecordManager();