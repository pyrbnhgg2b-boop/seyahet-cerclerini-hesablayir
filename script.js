// ============================================
// Səyahət Xərcləri Planlayıcısı — hesablama məntiqi
// ============================================

let CITIES = [];
let LAST_RESULTS = []; // hesablanmış nəticələr (filtr üçün saxlanır)

const cardsContainer = document.getElementById('cards-container');
const resultsSummary = document.getElementById('results-summary');
const filterQite = document.getElementById('filter-qite');
const filterPrice = document.getElementById('filter-price');
const form = document.getElementById('planner-form');

// 1) Şəhər məlumatını yüklə
fetch('data.json')
  .then(res => res.json())
  .then(data => {
    CITIES = data;
    populateContinentFilter(data);
  })
  .catch(err => {
    cardsContainer.innerHTML = `<div class="empty-state"><h3>Məlumat yüklənmədi</h3><p>data.json faylının index.html ilə eyni qovluqda olduğuna əmin ol.</p></div>`;
    console.error(err);
  });

function populateContinentFilter(data){
  const continents = [...new Set(data.map(c => c.qite))].sort();
  continents.forEach(q => {
    const opt = document.createElement('option');
    opt.value = q;
    opt.textContent = q;
    filterQite.appendChild(opt);
  });
}

// 2) Forma submit olduqda hesabla
form.addEventListener('submit', function(e){
  e.preventDefault();
  const budget = parseFloat(document.getElementById('budget').value);
  const days = parseInt(document.getElementById('days').value, 10);
  const styleMultiplier = parseFloat(document.getElementById('style').value);

  if(!budget || !days || budget <= 0 || days <= 0){
    resultsSummary.textContent = 'Zəhmət olmasa büdcə və gün sayını düzgün daxil et.';
    return;
  }

  LAST_RESULTS = calculateCityCosts(CITIES, budget, days, styleMultiplier);
  renderResults(LAST_RESULTS, budget);

  document.getElementById('results-section').scrollIntoView({behavior:'smooth'});
});

// 3) Əsas hesablama alqoritmi
// Gündəlik Xərc = (Otel + Yemək + Nəqliyyat) x Tərz Əmsalı
// Cəmi Xərc = (Gündəlik Xərc x Gün sayı) + (Gəzinti Xərcləri x Tərz Əmsalı)
function calculateCityCosts(cities, budget, days, styleMultiplier){
  return cities.map(city => {
    const dailyCost = (city.otel + city.yemek + city.neqliyyat) * styleMultiplier;
    const totalCost = (dailyCost * days) + (city.gezinti * styleMultiplier);
    const remaining = budget - totalCost;
    return {
      ...city,
      dailyCost: Math.round(dailyCost),
      totalCost: Math.round(totalCost),
      remaining: Math.round(remaining),
      fitsInBudget: totalCost <= budget
    };
  }).sort((a, b) => a.totalCost - b.totalCost);
}

// 4) Nəticələri ekrana çıxar
function renderResults(results, budget){
  const fitCount = results.filter(r => r.fitsInBudget).length;
  resultsSummary.textContent = `${budget}$ büdcəyə ${fitCount} / ${results.length} şəhər uyğun gəlir. Ən sərfəlidən başlayaraq sıralanıb.`;
  applyFiltersAndRender();
}

// 5) Filtrasiya (qitə + qiymət aralığı) tətbiq et və kartları çək
function applyFiltersAndRender(){
  if(LAST_RESULTS.length === 0) return;

  let filtered = [...LAST_RESULTS];

  const qiteVal = filterQite.value;
  if(qiteVal){
    filtered = filtered.filter(c => c.qite === qiteVal);
  }

  const priceVal = filterPrice.value;
  if(priceVal){
    const [min, max] = priceVal.split('-').map(Number);
    filtered = filtered.filter(c => c.totalCost >= min && c.totalCost <= max);
  }

  drawCards(filtered);
}

filterQite.addEventListener('change', applyFiltersAndRender);
filterPrice.addEventListener('change', applyFiltersAndRender);

function drawCards(results){
  if(results.length === 0){
    cardsContainer.innerHTML = `<div class="empty-state"><h3>Uyğun şəhər tapılmadı</h3><p>Büdcəni artır və ya filtrləri dəyiş.</p></div>`;
    return;
  }

  cardsContainer.innerHTML = results.map(city => `
    <div class="card ${city.fitsInBudget ? '' : 'over-budget'}">
      <div class="card-top">
        <div class="country">${city.olke} · ${city.qite}</div>
        <h3>${city.sheher}</h3>
        <p class="fact">${city.fakt}</p>
      </div>
      <div class="perf"></div>
      <div class="card-bottom">
        <div class="price mono">
          $${city.totalCost}
          <span>${city.fitsInBudget ? `qalıq: $${city.remaining}` : 'ümumi xərc'}</span>
        </div>
        <div class="badge ${city.fitsInBudget ? '' : 'over'}">${city.fitsInBudget ? 'Uyğundur' : 'Büdcəni artır'}</div>
      </div>
    </div>
  `).join('');
}
