// 직원 관리 JavaScript
class EmployeeManager {
    constructor() {
        this.employees = [];
        this.filteredEmployees = [];
        this.currentEmployee = null;
    }

    async loadEmployees() {
        try {
            const params = this.getFilterParams();
            const response = await window.app.fetchData('employees', params);
            this.employees = response.data || [];
            this.filteredEmployees = [...this.employees];
            this.renderEmployeeTable();
            this.updateDepartmentFilter();
        } catch (error) {
            console.error('직원 목록 로드 실패:', error);
            window.app.showNotification('직원 목록을 불러오는데 실패했습니다.', 'error');
        }
    }

    getFilterParams() {
        const searchTerm = document.getElementById('employee-search')?.value || '';
        const department = document.getElementById('employee-department-filter')?.value || '';
        const status = document.getElementById('employee-status-filter')?.value || '';

        const params = {};
        
        if (searchTerm) {
            params.search = searchTerm;
        }
        
        return params;
    }

    renderEmployeeTable() {
        const tbody = document.getElementById('employees-table-body');
        if (!tbody) return;

        // 클라이언트 사이드 필터링
        this.applyClientSideFilters();

        if (this.filteredEmployees.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="px-6 py-4 text-center text-gray-500">
                        등록된 직원이 없습니다.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.filteredEmployees.map(employee => `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    ${employee.employee_number}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${employee.name}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${employee.department}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${employee.position}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${this.getStatusBadgeColor(employee.status)}">
                        ${employee.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="employeeManager.editEmployee('${employee.id}')" 
                            class="text-indigo-600 hover:text-indigo-900 mr-3">
                        <i class="fas fa-edit"></i> 수정
                    </button>
                    <button onclick="employeeManager.deleteEmployee('${employee.id}')" 
                            class="text-red-600 hover:text-red-900">
                        <i class="fas fa-trash"></i> 삭제
                    </button>
                </td>
            </tr>
        `).join('');
    }

    applyClientSideFilters() {
        const department = document.getElementById('employee-department-filter')?.value || '';
        const status = document.getElementById('employee-status-filter')?.value || '';

        this.filteredEmployees = this.employees.filter(employee => {
            const matchesDepartment = !department || employee.department === department;
            const matchesStatus = !status || employee.status === status;
            
            return matchesDepartment && matchesStatus;
        });
    }

    getStatusBadgeColor(status) {
        switch (status) {
            case '재직': return 'bg-green-100 text-green-800';
            case '휴직': return 'bg-yellow-100 text-yellow-800';
            case '퇴사': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    updateDepartmentFilter() {
        const departmentFilter = document.getElementById('employee-department-filter');
        if (!departmentFilter) return;

        const departments = [...new Set(this.employees.map(emp => emp.department))].sort();
        
        departmentFilter.innerHTML = '<option value="">전체</option>';
        departments.forEach(dept => {
            departmentFilter.innerHTML += `<option value="${dept}">${dept}</option>`;
        });
    }

    async editEmployee(employeeId) {
        const employee = this.employees.find(emp => emp.id === employeeId);
        if (!employee) return;

        this.currentEmployee = employee;
        this.openEmployeeModal(employee);
    }

    async deleteEmployee(employeeId) {
        if (!confirm('정말로 이 직원을 삭제하시겠습니까?')) return;

        try {
            await window.app.deleteRecord('employees', employeeId);
            window.app.showNotification('직원이 삭제되었습니다.');
            this.loadEmployees();
        } catch (error) {
            console.error('직원 삭제 실패:', error);
            window.app.showNotification('직원 삭제에 실패했습니다.', 'error');
        }
    }

    openEmployeeModal(employee = null) {
        const isEdit = employee !== null;
        const modalTitle = isEdit ? '직원 정보 수정' : '새 직원 등록';

        const modalHtml = `
            <div class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50" id="employee-modal">
                <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                    <div class="mt-3">
                        <div class="flex justify-between items-center mb-4">
                            <h3 class="text-lg font-medium text-gray-900">${modalTitle}</h3>
                            <button onclick="employeeManager.closeModal()" class="text-gray-400 hover:text-gray-600">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        
                        <form id="employee-form" class="space-y-4">
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">직원번호 *</label>
                                <input type="text" id="employee-number" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? employee.employee_number : ''}"
                                       ${isEdit ? 'readonly' : ''}>
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">이름 *</label>
                                <input type="text" id="employee-name" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? employee.name : ''}">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">부서 *</label>
                                <input type="text" id="employee-department" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? employee.department : ''}">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">직급 *</label>
                                <input type="text" id="employee-position" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? employee.position : ''}">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">입사일 *</label>
                                <input type="date" id="employee-hire-date" required
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? new Date(employee.hire_date).toISOString().split('T')[0] : ''}">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">이메일</label>
                                <input type="email" id="employee-email"
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? employee.email : ''}">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">연락처</label>
                                <input type="tel" id="employee-phone"
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                       value="${employee ? employee.phone : ''}">
                            </div>
                            
                            <div>
                                <label class="block text-sm font-medium text-gray-700 mb-1">재직상태 *</label>
                                <select id="employee-status" required
                                        class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="재직" ${employee && employee.status === '재직' ? 'selected' : ''}>재직</option>
                                    <option value="휴직" ${employee && employee.status === '휴직' ? 'selected' : ''}>휴직</option>
                                    <option value="퇴사" ${employee && employee.status === '퇴사' ? 'selected' : ''}>퇴사</option>
                                </select>
                            </div>
                            
                            <div class="flex justify-end space-x-3 pt-4">
                                <button type="button" onclick="employeeManager.closeModal()"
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
        document.getElementById('employee-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEmployee(isEdit);
        });

        // 첫 번째 입력 필드에 포커스
        setTimeout(() => {
            document.getElementById(isEdit ? 'employee-name' : 'employee-number').focus();
        }, 100);
    }

    async saveEmployee(isEdit) {
        const formData = {
            employee_number: document.getElementById('employee-number').value,
            name: document.getElementById('employee-name').value,
            department: document.getElementById('employee-department').value,
            position: document.getElementById('employee-position').value,
            hire_date: new Date(document.getElementById('employee-hire-date').value).getTime(),
            email: document.getElementById('employee-email').value,
            phone: document.getElementById('employee-phone').value,
            status: document.getElementById('employee-status').value
        };

        try {
            if (isEdit) {
                await window.app.updateRecord('employees', this.currentEmployee.id, formData);
                window.app.showNotification('직원 정보가 수정되었습니다.');
            } else {
                await window.app.createRecord('employees', formData);
                window.app.showNotification('새 직원이 등록되었습니다.');
            }

            this.closeModal();
            this.loadEmployees();
        } catch (error) {
            console.error('직원 저장 실패:', error);
            window.app.showNotification('직원 정보 저장에 실패했습니다.', 'error');
        }
    }

    closeModal() {
        document.getElementById('modal-container').innerHTML = '';
        this.currentEmployee = null;
    }

    // 직원 데이터 내보내기 (CSV)
    exportToCSV() {
        const headers = ['직원번호', '이름', '부서', '직급', '입사일', '이메일', '연락처', '상태'];
        const csvContent = [
            headers.join(','),
            ...this.filteredEmployees.map(emp => [
                emp.employee_number,
                emp.name,
                emp.department,
                emp.position,
                window.app.formatDate(emp.hire_date),
                emp.email || '',
                emp.phone || '',
                emp.status
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `직원목록_${new Date().toISOString().slice(0, 10)}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// 전역 함수들
function openEmployeeModal() {
    window.employeeManager.openEmployeeModal();
}

// 직원 관리자 초기화
window.employeeManager = new EmployeeManager();