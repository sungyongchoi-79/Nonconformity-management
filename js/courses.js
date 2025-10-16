// 교육과정 관리 JavaScript
class CourseManager {
    constructor() {
        this.courses = [];
        this.filteredCourses = [];
        this.currentCourse = null;
    }

    async loadCourses() {
        try {
            const params = this.getFilterParams();
            const response = await window.app.fetchData('courses', params);
            this.courses = response.data || [];
            this.filteredCourses = [...this.courses];
            this.renderCourseTable();
        } catch (error) {
            console.error('교육과정 목록 로드 실패:', error);
            window.app.showNotification('교육과정 목록을 불러오는데 실패했습니다.', 'error');
        }
    }

    getFilterParams() {
        const searchTerm = document.getElementById('course-search')?.value || '';
        const params = {};
        
        if (searchTerm) {
            params.search = searchTerm;
        }
        
        return params;
    }

    renderCourseTable() {
        const tbody = document.getElementById('courses-table-body');
        if (!tbody) return;

        // 클라이언트 사이드 필터링
        this.applyClientSideFilters();

        if (this.filteredCourses.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-gray-500">
                        등록된 교육과정이 없습니다.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.filteredCourses.map(course => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${course.course_code}
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">
                    <div class="font-medium">${course.course_name}</div>
                    <div class="text-gray-500 text-xs">${course.instructor}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${this.getCategoryBadgeColor(course.category)}">
                        ${course.category}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${course.duration_hours}시간
                    ${course.required_renewal ? `<br><span class="text-xs text-gray-500">갱신: ${course.renewal_period_months}개월</span>` : ''}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${this.getStatusBadgeColor(course.status)}">
                        ${course.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="courseManager.viewCourse('${course.id}')" 
                            class="text-blue-600 hover:text-blue-900 mr-3">
                        <i class="fas fa-eye"></i> 보기
                    </button>
                    <button onclick="courseManager.editCourse('${course.id}')" 
                            class="text-indigo-600 hover:text-indigo-900 mr-3">
                        <i class="fas fa-edit"></i> 수정
                    </button>
                    <button onclick="courseManager.deleteCourse('${course.id}')" 
                            class="text-red-600 hover:text-red-900">
                        <i class="fas fa-trash"></i> 삭제
                    </button>
                </td>
            </tr>
        `).join('');
    }

    applyClientSideFilters() {
        const category = document.getElementById('course-category-filter')?.value || '';
        const status = document.getElementById('course-status-filter')?.value || '';

        this.filteredCourses = this.courses.filter(course => {
            const matchesCategory = !category || course.category === category;
            const matchesStatus = !status || course.status === status;
            
            return matchesCategory && matchesStatus;
        });
    }

    getCategoryBadgeColor(category) {
        const colors = {
            'SQS': 'bg-blue-100 text-blue-800',
            'IATF': 'bg-purple-100 text-purple-800',
            '산업안전': 'bg-red-100 text-red-800',
            '직무교육': 'bg-green-100 text-green-800',
            '소방안전': 'bg-orange-100 text-orange-800',
            '학습조직': 'bg-yellow-100 text-yellow-800',
            '기타': 'bg-gray-100 text-gray-800'
        };
        return colors[category] || 'bg-gray-100 text-gray-800';
    }

    getStatusBadgeColor(status) {
        switch (status) {
            case '활성': return 'bg-green-100 text-green-800';
            case '비활성': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    async viewCourse(courseId) {
        const course = this.courses.find(c => c.id === courseId);
        if (!course) return;

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="course-view-modal">
                <div class="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-6">
                            <h3 class="text-2xl font-bold text-gray-900">${course.course_name}</h3>
                            <button onclick="courseManager.closeModal()" class="text-gray-400 hover:text-gray-600 text-xl">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">과정코드</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${course.course_code}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육분류</label>
                                    <span class="px-3 py-1 inline-flex text-sm font-medium rounded-full ${this.getCategoryBadgeColor(course.category)}">
                                        ${course.category}
                                    </span>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육시간</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${course.duration_hours}시간</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">강사명</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${course.instructor}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">대상자</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${course.target_audience}</div>
                                </div>
                            </div>
                            
                            <div class="space-y-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">재교육 필요여부</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">
                                        ${course.required_renewal ? '예' : '아니오'}
                                        ${course.required_renewal ? `(${course.renewal_period_months}개월 주기)` : ''}
                                    </div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">상태</label>
                                    <span class="px-3 py-1 inline-flex text-sm font-medium rounded-full ${this.getStatusBadgeColor(course.status)}">
                                        ${course.status}
                                    </span>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">등록일</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${window.app.formatDateTime(course.created_at)}</div>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">수정일</label>
                                    <div class="px-3 py-2 bg-gray-50 border rounded-md">${window.app.formatDateTime(course.updated_at)}</div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="mt-6 space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">교육목표</label>
                                <div class="px-3 py-2 bg-gray-50 border rounded-md min-h-20">
                                    ${course.objectives || ''}
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-2">교육내용 설명</label>
                                <div class="px-3 py-2 bg-gray-50 border rounded-md min-h-32">
                                    ${course.description || ''}
                                </div>
                            </div>
                        </div>
                        
                        <div class="flex justify-end space-x-3 pt-6">
                            <button onclick="courseManager.editCourse('${course.id}')"
                                    class="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
                                수정하기
                            </button>
                            <button onclick="courseManager.closeModal()"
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

    async editCourse(courseId) {
        const course = this.courses.find(c => c.id === courseId);
        if (!course) return;

        this.currentCourse = course;
        this.openCourseModal(course);
    }

    async deleteCourse(courseId) {
        if (!confirm('정말로 이 교육과정을 삭제하시겠습니까?')) return;

        try {
            await window.app.deleteRecord('courses', courseId);
            window.app.showNotification('교육과정이 삭제되었습니다.');
            this.loadCourses();
        } catch (error) {
            console.error('교육과정 삭제 실패:', error);
            window.app.showNotification('교육과정 삭제에 실패했습니다.', 'error');
        }
    }

    openCourseModal(course = null) {
        const isEdit = course !== null;
        const modalTitle = isEdit ? '교육과정 정보 수정' : '새 교육과정 등록';

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="course-modal">
                <div class="relative top-10 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-4">
                            <h3 class="text-lg font-medium text-gray-900">${modalTitle}</h3>
                            <button onclick="courseManager.closeModal()" class="text-gray-400 hover:text-gray-600">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <form id="course-form" class="space-y-4">
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">과정코드 *</label>
                                    <input type="text" id="course-code" required
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${course ? course.course_code : ''}"
                                           ${isEdit ? 'readonly' : ''}>
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육분류 *</label>
                                    <select id="course-category" required
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                        <option value="">선택하세요</option>
                                        <option value="SQS" ${course && course.category === 'SQS' ? 'selected' : ''}>SQS</option>
                                        <option value="IATF" ${course && course.category === 'IATF' ? 'selected' : ''}>IATF</option>
                                        <option value="산업안전" ${course && course.category === '산업안전' ? 'selected' : ''}>산업안전</option>
                                        <option value="직무교육" ${course && course.category === '직무교육' ? 'selected' : ''}>직무교육</option>
                                        <option value="소방안전" ${course && course.category === '소방안전' ? 'selected' : ''}>소방안전</option>
                                        <option value="학습조직" ${course && course.category === '학습조직' ? 'selected' : ''}>학습조직</option>
                                        <option value="기타" ${course && course.category === '기타' ? 'selected' : ''}>기타</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">교육과정명 *</label>
                                <input type="text" id="course-name" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${course ? course.course_name : ''}">
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">교육시간(시) *</label>
                                    <input type="number" id="course-duration" required min="1" step="0.5"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${course ? course.duration_hours : ''}">
                                </div>
                                
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">강사명 *</label>
                                    <input type="text" id="course-instructor" required
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${course ? course.instructor : ''}">
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">대상자 *</label>
                                <input type="text" id="course-target-audience" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${course ? course.target_audience : ''}"
                                       placeholder="예: 전 직원, 품질관리부, 생산부 등">
                            </div>
                            
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-sm font-medium text-gray-700 mb-1">재교육 필요</label>
                                    <select id="course-renewal-required"
                                            class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            onchange="courseManager.toggleRenewalPeriod()">
                                        <option value="false" ${course && !course.required_renewal ? 'selected' : ''}>아니오</option>
                                        <option value="true" ${course && course.required_renewal ? 'selected' : ''}>예</option>
                                    </select>
                                </div>
                                
                                <div id="renewal-period-container" style="display: ${course && course.required_renewal ? 'block' : 'none'}">
                                    <label class="block text-sm font-medium text-gray-700 mb-1">재교육 주기(개월)</label>
                                    <input type="number" id="course-renewal-period" min="1"
                                           class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                           value="${course ? course.renewal_period_months || '' : ''}">
                                </div>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">교육목표</label>
                                <textarea id="course-objectives" rows="3"
                                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="교육을 통해 달성하고자 하는 목표를 입력하세요">${course ? course.objectives || '' : ''}</textarea>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">교육내용 설명</label>
                                <textarea id="course-description" rows="4"
                                          class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                          placeholder="교육의 주요 내용과 커리큘럼을 입력하세요">${course ? course.description || '' : ''}</textarea>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">상태 *</label>
                                <select id="course-status" required
                                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="활성" ${course && course.status === '활성' ? 'selected' : ''}>활성</option>
                                    <option value="비활성" ${course && course.status === '비활성' ? 'selected' : ''}>비활성</option>
                                </select>
                            </div>
                            
                            <div class="flex justify-end space-x-3 pt-4">
                                <button type="button" onclick="courseManager.closeModal()"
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
        document.getElementById('course-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveCourse(isEdit);
        });

        // 첫 번째 입력 필드에 포커스
        setTimeout(() => {
            document.getElementById(isEdit ? 'course-name' : 'course-code').focus();
        }, 100);
    }

    toggleRenewalPeriod() {
        const renewalRequired = document.getElementById('course-renewal-required').value === 'true';
        const renewalContainer = document.getElementById('renewal-period-container');
        
        if (renewalRequired) {
            renewalContainer.style.display = 'block';
            document.getElementById('course-renewal-period').required = true;
        } else {
            renewalContainer.style.display = 'none';
            document.getElementById('course-renewal-period').required = false;
            document.getElementById('course-renewal-period').value = '';
        }
    }

    async saveCourse(isEdit) {
        const formData = {
            course_code: document.getElementById('course-code').value,
            course_name: document.getElementById('course-name').value,
            category: document.getElementById('course-category').value,
            duration_hours: parseFloat(document.getElementById('course-duration').value),
            instructor: document.getElementById('course-instructor').value,
            target_audience: document.getElementById('course-target-audience').value,
            required_renewal: document.getElementById('course-renewal-required').value === 'true',
            renewal_period_months: document.getElementById('course-renewal-period').value ? 
                parseInt(document.getElementById('course-renewal-period').value) : null,
            objectives: document.getElementById('course-objectives').value,
            description: document.getElementById('course-description').value,
            status: document.getElementById('course-status').value
        };

        try {
            if (isEdit) {
                await window.app.updateRecord('courses', this.currentCourse.id, formData);
                window.app.showNotification('교육과정 정보가 수정되었습니다.');
            } else {
                await window.app.createRecord('courses', formData);
                window.app.showNotification('새 교육과정이 등록되었습니다.');
            }

            this.closeModal();
            this.loadCourses();
        } catch (error) {
            console.error('교육과정 저장 실패:', error);
            window.app.showNotification('교육과정 정보 저장에 실패했습니다.', 'error');
        }
    }

    closeModal() {
        document.getElementById('modal-container').innerHTML = '';
        this.currentCourse = null;
    }

    // 교육과정 데이터 내보내기 (CSV)
    exportToCSV() {
        const headers = ['과정코드', '과정명', '분류', '교육시간', '강사', '대상자', '재교육필요', '재교육주기', '상태'];
        const csvContent = [
            headers.join(','),
            ...this.filteredCourses.map(course => [
                course.course_code,
                course.course_name,
                course.category,
                course.duration_hours,
                course.instructor,
                course.target_audience,
                course.required_renewal ? '예' : '아니오',
                course.renewal_period_months || '',
                course.status
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `교육과정목록_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// 전역 함수들
function openCourseModal() {
    window.courseManager.openCourseModal();
}

// 교육과정 관리자 초기화
window.courseManager = new CourseManager();