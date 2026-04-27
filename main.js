(function () {
    // --- DOM элементы ---
    const ageEl = document.getElementById('cc-age');
    const heightEl = document.getElementById('cc-height');
    const weightEl = document.getElementById('cc-weight');
    const activityEl = document.getElementById('cc-activity');
    const activityDescEl = document.getElementById('cc-activity-desc');
    const goalEl = document.getElementById('cc-goal');
    const healthEl = document.getElementById('cc-health');
    const resultEl = document.getElementById('cc-result');
    const errorEl = document.getElementById('cc-error');
    const btnEl = document.getElementById('cc-calc-btn');

    // --- Описания уровней активности ---
    const activityDescriptions = {
        '1.35': '1️⃣ Среднеактивный образ жизни — 3–4 тренировки в неделю, до 4000 шагов в день.',
        '1.525': '2️⃣ Активный образ жизни — 3–4 тренировки в неделю, активная работа, хорошая подвижность, 5000+ шагов в день и/или дополнительные кардио-сессии.',
        '1.72': '3️⃣ Очень активный образ жизни — работа повышенной сложности, 6–7 тренировок в неделю, профессиональный спорт, 10000+ шагов и/или регулярные кардио-сессии.'
    };

    // --- Обновление текста описания активности ---
    function updateActivityDescription() {
        const value = activityEl.value;
        activityDescEl.textContent = activityDescriptions[value] || '';
    }

    // --- Округление вниз (как в исходном коде) ---
    function floorValue(value) {
        return Math.floor(value);
    }

    // --- Расчёт макронутриентов (белки, жиры, углеводы) ---
    function calculateMacros(dailyNorm, weight, height, proteinCoeff, fatCoeff) {
        const heightMeters = height / 100;
        const bmi = weight / (heightMeters * heightMeters);

        let calcWeight = weight;
        let finalProteinCoeff = proteinCoeff;

        // Если ИМТ > 25, корректируем расчётный вес и коэффициент белка
        if (bmi > 25) {
            calcWeight = height - 96;
            finalProteinCoeff = 1.7;
        }

        const protein = finalProteinCoeff * calcWeight;
        const proteinKcal = protein * 4;      // 1г белка = 4 ккал

        const fats = calcWeight * fatCoeff;
        const fatsKcal = fats * 9;            // 1г жира = 9 ккал

        const bfKcal = proteinKcal + fatsKcal;
        const carbs = (dailyNorm - bfKcal) / 4; // Оставшиеся калории на углеводы

        return {
            bmi: bmi,
            calcWeight: calcWeight,
            protein: floorValue(protein),
            fats: floorValue(fats),
            carbs: floorValue(carbs),
            calories: floorValue(dailyNorm)
        };
    }

    // --- Заполнение описания активности при загрузке ---
    updateActivityDescription();
    activityEl.addEventListener('change', updateActivityDescription);

    // --- Обработка клика по кнопке "Рассчитать" ---
    btnEl.addEventListener('click', function () {
        // 1. Получаем значения из полей
        const age = parseFloat(ageEl.value);
        const height = parseFloat(heightEl.value);
        const weight = parseFloat(weightEl.value);
        const activity = parseFloat(activityEl.value);
        const goal = goalEl.value;
        const healthCoeff = parseFloat(healthEl.value);

        // 2. Валидация
        if (!age || !height || !weight || age <= 0 || height <= 0 || weight <= 0) {
            errorEl.style.display = 'block';
            resultEl.style.display = 'none';
            return;
        }

        errorEl.style.display = 'none';

        // 3. Базовый расчёт по формуле Миффлина-Сан-Жеора (для женщин)
        // Формула: (10 * вес) + (6.25 * рост) - (5 * возраст) - 161
        const baseBMR = (10 * weight) + (6.25 * height) - (5 * age) - 161;
        const maintenanceCalories = baseBMR * activity; // калории на поддержание

        const proteinCoeff = 1.8;   // г белка на кг веса
        const fatCoeff = 1;         // г жира на кг веса

        // 4. Логика в зависимости от цели
        if (goal === 'cut') {
            // Дефицит -10% и -20%
            const dailyNorm10 = maintenanceCalories * 0.9 * healthCoeff;
            const dailyNorm20 = maintenanceCalories * 0.8 * healthCoeff;

            const result10 = calculateMacros(dailyNorm10, weight, height, proteinCoeff, fatCoeff);
            const result20 = calculateMacros(dailyNorm20, weight, height, proteinCoeff, fatCoeff);

            resultEl.innerHTML = `
                        <div class="cc-result-block">
                            <h3>Ура! Лови свой расчет КБЖУ на -10%</h3>
                            <p><strong>Всего калорий на сушку:</strong> ${result10.calories} Ккал</p>
                            <p><strong>Кол-во белка:</strong> ${result10.protein} гр.</p>
                            <p><strong>Кол-во жиров:</strong> ${result10.fats} гр.</p>
                            <p><strong>Кол-во углеводов:</strong> ${result10.carbs} гр.</p>
                        </div>

                        <div class="cc-result-block">
                            <h3>Лови свой расчет КБЖУ на -20%</h3>
                            <p><strong>Всего калорий на сушку:</strong> ${result20.calories} Ккал</p>
                            <p><strong>Кол-во белка:</strong> ${result20.protein} гр.</p>
                            <p><strong>Кол-во жиров:</strong> ${result20.fats} гр.</p>
                            <p><strong>Кол-во углеводов:</strong> ${result20.carbs} гр.</p>
                        </div>

                        <div class="cc-note">
                            P.S. независимо от твоего исходника, начинай с дефицита -10%. Затем можно плавно повышать дефицит до -20%, если это потребуется.
                        </div>
                    `;
        } else {
            // Рекомпозиция или набор массы
            let finalMaintenance = maintenanceCalories;

            if (goal === 'bulk') {
                // Профицит +13% для набора (как в оригинале)
                finalMaintenance = maintenanceCalories + (13 / 100 * maintenanceCalories);
            }
            // Для рекомпозиции (goal === 'recomp') оставляем калории на поддержании

            const dailyNorm = finalMaintenance * healthCoeff;
            const result = calculateMacros(dailyNorm, weight, height, proteinCoeff, fatCoeff);

            resultEl.innerHTML = `
                        <div class="cc-result-block">
                            <h3>Ура! Лови свой расчет КБЖУ</h3>
                            <p><strong>Всего калорий:</strong> ${result.calories} Ккал</p>
                            <p><strong>Кол-во белка:</strong> ${result.protein} гр.</p>
                            <p><strong>Кол-во жиров:</strong> ${result.fats} гр.</p>
                            <p><strong>Кол-во углеводов:</strong> ${result.carbs} гр.</p>
                        </div>
                    `;
        }

        // Показываем блок с результатами
        resultEl.style.display = 'block';
    });
})();