// 대시보드 JavaScript
class DashboardManager {
    constructor() {
        this.employees = [];
        this.courses = [];
        this.trainingRecords = [];
        this.trainingPlans = [];
        this.charts = {};
    }

    async init() {
        await this.loadAllData();
        this.updateStatistics();
        this.initializeCharts();
        this.updatePlanProgress();
    }

    async refresh() {
        await this.loadAllData();
        this.updateStatistics();
        this.updateCharts();
        this.updatePlanProgress();
    }

    async loadAllData() {
        try {
            const [employeesResponse, coursesResponse, recordsResponse, plansResponse] = await Promise.all([
                window.app.fetchData('employees'),
                window.app.fetchData('courses'),
                window.app.fetchData('training_records'),
                window.app.fetchData('training_plans')
            ]);

            this.employees = employeesResponse.data || [];
            this.courses = coursesResponse.data || [];
            this.trainingRecords = recordsResponse.data || [];
            this.trainingPlans = plansResponse.data || [];
        } catch (error) {
            console.error('대시보드 데이터 로드 실패:', error);
        }
    }

    updateStatistics() {
        // 총 직원 수
        const totalEmployees = this.employees.filter(emp => emp.status === '재직').length;
        document.getElementById('total-employees').textContent = totalEmployees;

        // 총 교육과정 수
        const totalCourses = this.courses.filter(course => course.status === '활성').length;
        document.getElementById('total-courses').textContent = totalCourses;

        // 완료된 교육 수
        const completedTrainings = this.trainingRecords.filter(record => record.status === '수료').length;
        document.getElementById('completed-trainings').textContent = completedTrainings;

        // 만료 예정 인증서 수
        const expiringCertifications = this.getExpiringCertifications();
        document.getElementById('expiring-certifications').textContent = expiringCertifications;
    }

    getExpiringCertifications() {
        const now = new Date();
        const threeMonthsLater = new Date();
        threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

        return this.trainingRecords.filter(record => {
            if (!record.next_renewal_date || record.status !== '수료') return false;
            
            const renewalDate = new Date(record.next_renewal_date);
            return renewalDate >= now && renewalDate <= threeMonthsLater;
        }).length;
    }

    initializeCharts() {
        this.createCategoryChart();
        this.createMonthlyChart();
    }

    updateCharts() {
        // 기존 차트 업데이트
        if (this.charts.categoryChart) {
            this.updateCategoryChart();
        }
        if (this.charts.monthlyChart) {
            this.updateMonthlyChart();
        }
    }

    createCategoryChart() {
        const ctx = document.getElementById('categoryChart');
        if (!ctx) return;

        const categoryData = this.getCategoryData();

        this.charts.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: categoryData.labels,
                datasets: [{
                    data: categoryData.data,
                    backgroundColor: [
                        '#3B82F6', // 파란색 (SQS)
                        '#8B5CF6', // 보라색 (IATF)
                        '#EF4444', // 빨간색 (산업안전)
                        '#10B981', // 녹색 (직무교육)
                        '#F97316', // 주황색 (소방안전)
                        '#F59E0B', // 노란색 (학습조직)
                        '#6B7280'  // 회색 (기타)
                    ],
                    borderWidth: 2,
                    borderColor: '#FFFFFF'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value}건 (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    getCategoryData() {
        const categoryCount = {};
        
        // 교육과정별 완료된 교육 수 계산
        this.trainingRecords.forEach(record => {
            if (record.status === '수료') {
                const course = this.courses.find(c => c.id === record.course_id);
                if (course) {
                    categoryCount[course.category] = (categoryCount[course.category] || 0) + 1;
                }
            }
        });

        const labels = Object.keys(categoryCount);
        const data = Object.values(categoryCount);

        return { labels, data };
    }

    updateCategoryChart() {
        if (!this.charts.categoryChart) return;

        const categoryData = this.getCategoryData();
        this.charts.categoryChart.data.labels = categoryData.labels;
        this.charts.categoryChart.data.datasets[0].data = categoryData.data;
        this.charts.categoryChart.update();
    }

    createMonthlyChart() {
        const ctx = document.getElementById('monthlyChart');
        if (!ctx) return;

        const monthlyData = this.getMonthlyData();

        this.charts.monthlyChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: monthlyData.labels,
                datasets: [{
                    label: '완료된 교육',
                    data: monthlyData.completed,
                    borderColor: '#3B82F6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }, {
                    label: '계획된 교육',
                    data: monthlyData.planned,
                    borderColor: '#10B981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 20
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: '월'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: '교육 건수'
                        },
                        beginAtZero: true
                    }
                },
                interaction: {
                    intersect: false,
                    mode: 'index'
                }
            }
        });
    }

    getMonthlyData() {
        const currentYear = new Date().getFullYear();
        const months = ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'];
        const completedData = new Array(12).fill(0);
        const plannedData = new Array(12).fill(0);

        // 완료된 교육 월별 집계
        this.trainingRecords.forEach(record => {
            if (record.status === '수료' && record.completion_date) {
                const date = new Date(record.completion_date);
                if (date.getFullYear() === currentYear) {
                    completedData[date.getMonth()]++;
                }
            }
        });

        // 계획된 교육 월별 집계
        this.trainingPlans.forEach(plan => {
            if (plan.year === currentYear && plan.planned_date) {
                const date = new Date(plan.planned_date);
                plannedData[date.getMonth()]++;
            }
        });

        return {
            labels: months,
            completed: completedData,
            planned: plannedData
        };
    }

    updateMonthlyChart() {
        if (!this.charts.monthlyChart) return;

        const monthlyData = this.getMonthlyData();
        this.charts.monthlyChart.data.datasets[0].data = monthlyData.completed;
        this.charts.monthlyChart.data.datasets[1].data = monthlyData.planned;
        this.charts.monthlyChart.update();
    }

    updatePlanProgress() {
        const progressContainer = document.getElementById('plan-progress');
        if (!progressContainer) return;

        const currentYear = new Date().getFullYear();
        const quarterlyProgress = this.getQuarterlyProgress(currentYear);

        progressContainer.innerHTML = quarterlyProgress.map(quarter => `
            <div class="bg-gray-50 p-4 rounded-lg">
                <div class="flex justify-between items-center mb-2">
                    <h4 class="text-sm font-medium text-gray-900">${quarter.name}</h4>
                    <span class="text-sm text-gray-500">${quarter.completedPlans}/${quarter.totalPlans} 완료</span>
                </div>
                
                <div class="mb-3">
                    <div class="flex justify-between text-xs text-gray-600 mb-1">
                        <span>계획 달성률</span>
                        <span>${quarter.planCompletionRate}%</span>
                    </div>
                    <div class="w-full bg-gray-200 rounded-full h-2">
                        <div class="bg-blue-600 h-2 rounded-full" style="width: ${quarter.planCompletionRate}%"></div>
                    </div>
                </div>
                
                <div class="mb-3">
                    <div class="flex justify-between text-xs text-gray-600 mb-1">
                        <span>인원 달성률</span>
                        <span>${quarter.participantAchievementRate}%</span>
                    </div>
                    <div class="w-full bg-gray-200 rounded-full h-2">
                        <div class="bg-green-600 h-2 rounded-full" style="width: ${quarter.participantAchievementRate}%"></div>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4 text-xs text-gray-600">
                    <div>
                        <div class="font-medium">계획 인원</div>
                        <div>${quarter.plannedParticipants.toLocaleString()}명</div>
                    </div>
                    <div>
                        <div class="font-medium">실제 인원</div>
                        <div>${quarter.actualParticipants.toLocaleString()}명</div>
                    </div>
                </div>
                
                ${quarter.budget && quarter.actualCost ? `
                    <div class="mt-3 pt-3 border-t border-gray-200">
                        <div class="grid grid-cols-2 gap-4 text-xs text-gray-600">
                            <div>
                                <div class="font-medium">예산</div>
                                <div>${quarter.budget.toLocaleString()}원</div>
                            </div>
                            <div>
                                <div class="font-medium">실제 비용</div>
                                <div>${quarter.actualCost.toLocaleString()}원</div>
                            </div>
                        </div>
                        <div class="mt-2">
                            <div class="flex justify-between text-xs text-gray-600 mb-1">
                                <span>예산 집행률</span>
                                <span>${quarter.budgetExecutionRate}%</span>
                            </div>
                            <div class="w-full bg-gray-200 rounded-full h-2">
                                <div class="${quarter.budgetExecutionRate > 100 ? 'bg-red-600' : 'bg-yellow-600'} h-2 rounded-full" 
                                     style="width: ${Math.min(quarter.budgetExecutionRate, 100)}%"></div>
                            </div>
                        </div>
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    getQuarterlyProgress(year) {
        const quarters = [];

        for (let quarter = 1; quarter <= 4; quarter++) {
            const quarterPlans = this.trainingPlans.filter(plan => 
                plan.year === year && plan.quarter === quarter
            );

            const totalPlans = quarterPlans.length;
            const completedPlans = quarterPlans.filter(plan => plan.status === '완료').length;
            const plannedParticipants = quarterPlans.reduce((sum, plan) => sum + (plan.planned_participants || 0), 0);
            const actualParticipants = quarterPlans.reduce((sum, plan) => sum + (plan.actual_participants || 0), 0);
            const totalBudget = quarterPlans.reduce((sum, plan) => sum + (plan.budget || 0), 0);
            const totalActualCost = quarterPlans.reduce((sum, plan) => sum + (plan.actual_cost || 0), 0);

            const planCompletionRate = totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;
            const participantAchievementRate = plannedParticipants > 0 ? 
                Math.round((actualParticipants / plannedParticipants) * 100) : 0;
            const budgetExecutionRate = totalBudget > 0 ? 
                Math.round((totalActualCost / totalBudget) * 100) : 0;

            quarters.push({
                name: `${year}년 ${quarter}분기`,
                totalPlans,
                completedPlans,
                plannedParticipants,
                actualParticipants,
                budget: totalBudget,
                actualCost: totalActualCost,
                planCompletionRate,
                participantAchievementRate,
                budgetExecutionRate
            });
        }

        return quarters;
    }

    // 만료 예정 인증서 목록 조회
    getExpiringSoon() {
        const now = new Date();
        const threeMonthsLater = new Date();
        threeMonthsLater.setMonth(threeMonthsLater.getMonth() + 3);

        return this.trainingRecords
            .filter(record => {
                if (!record.next_renewal_date || record.status !== '수료') return false;
                
                const renewalDate = new Date(record.next_renewal_date);
                return renewalDate >= now && renewalDate <= threeMonthsLater;
            })
            .map(record => {
                const employee = this.employees.find(emp => emp.id === record.employee_id);
                const course = this.courses.find(c => c.id === record.course_id);
                
                return {
                    employee: employee ? employee.name : '알 수 없음',
                    course: course ? course.course_name : '알 수 없음',
                    renewalDate: new Date(record.next_renewal_date),
                    daysLeft: Math.ceil((new Date(record.next_renewal_date) - now) / (1000 * 60 * 60 * 24))
                };
            })
            .sort((a, b) => a.renewalDate - b.renewalDate);
    }

    // 부서별 교육 현황
    getDepartmentTrainingStatus() {
        const departmentStats = {};

        this.employees.forEach(employee => {
            if (employee.status === '재직') {
                const dept = employee.department;
                if (!departmentStats[dept]) {
                    departmentStats[dept] = {
                        totalEmployees: 0,
                        trainedEmployees: 0,
                        completedTrainings: 0
                    };
                }
                departmentStats[dept].totalEmployees++;

                // 해당 직원의 완료된 교육 수 계산
                const employeeTrainings = this.trainingRecords.filter(record => 
                    record.employee_id === employee.id && record.status === '수료'
                );

                if (employeeTrainings.length > 0) {
                    departmentStats[dept].trainedEmployees++;
                    departmentStats[dept].completedTrainings += employeeTrainings.length;
                }
            }
        });

        // 교육 참여율 계산
        Object.keys(departmentStats).forEach(dept => {
            const stats = departmentStats[dept];
            stats.participationRate = stats.totalEmployees > 0 ? 
                Math.round((stats.trainedEmployees / stats.totalEmployees) * 100) : 0;
            stats.averageTrainings = stats.trainedEmployees > 0 ? 
                Math.round(stats.completedTrainings / stats.trainedEmployees * 10) / 10 : 0;
        });

        return departmentStats;
    }

    // 교육 효과성 분석
    getTrainingEffectiveness() {
        const courseEffectiveness = {};

        this.courses.forEach(course => {
            const courseRecords = this.trainingRecords.filter(record => record.course_id === course.id);
            const totalRecords = courseRecords.length;
            const completedRecords = courseRecords.filter(record => record.status === '수료').length;
            const passedRecords = courseRecords.filter(record => 
                record.score !== null && record.pass_score !== null && record.score >= record.pass_score
            ).length;

            const completionRate = totalRecords > 0 ? Math.round((completedRecords / totalRecords) * 100) : 0;
            const passRate = courseRecords.filter(r => r.score !== null && r.pass_score !== null).length > 0 ? 
                Math.round((passedRecords / courseRecords.filter(r => r.score !== null && r.pass_score !== null).length) * 100) : 0;

            courseEffectiveness[course.id] = {
                courseName: course.course_name,
                category: course.category,
                totalRecords,
                completedRecords,
                completionRate,
                passRate,
                averageScore: this.calculateAverageScore(courseRecords)
            };
        });

        return courseEffectiveness;
    }

    calculateAverageScore(records) {
        const scoredRecords = records.filter(record => record.score !== null && record.score !== undefined);
        if (scoredRecords.length === 0) return 0;

        const totalScore = scoredRecords.reduce((sum, record) => sum + record.score, 0);
        return Math.round((totalScore / scoredRecords.length) * 10) / 10;
    }

    // 대시보드 데이터 내보내기
    async exportDashboardData() {
        const data = {
            statistics: {
                totalEmployees: this.employees.filter(emp => emp.status === '재직').length,
                totalCourses: this.courses.filter(course => course.status === '활성').length,
                completedTrainings: this.trainingRecords.filter(record => record.status === '수료').length,
                expiringCertifications: this.getExpiringCertifications()
            },
            quarterlyProgress: this.getQuarterlyProgress(new Date().getFullYear()),
            departmentStats: this.getDepartmentTrainingStatus(),
            courseEffectiveness: this.getTrainingEffectiveness(),
            expiringSoon: this.getExpiringSoon()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `교육현황대시보드_${new Date().toISOString().slice(0, 10)}.json`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

// 대시보드 관리자 초기화
window.dashboardManager = new DashboardManager();