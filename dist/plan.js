(() => {
  const rooms = [
    { id: 'living', name: 'Гостиная-кухня', area: 62, description: 'Панорамные окна выходят к озеру. Из столовой можно выйти прямо на террасу.' },
    { id: 'private', name: 'Приватная зона', area: 76, description: 'В тихом крыле две спальни, кабинет и ванная. Из кабинета за рабочим столом видно озеро.' },
    { id: 'service', name: 'Вход и хозяйственные', area: 48, description: 'Прихожая со стороны леса, гостевой санузел, постирочная и кладовая при кухне.' },
    { id: 'deck', name: 'Терраса', area: 48, description: 'Каменные плиты продолжают пол гостиной на открытом воздухе. Площадь террасы учитывается отдельно от площади дома.' }
  ];

  const bed = (x, y, width, height) => `
    <g transform="translate(${x} ${y})">
      <rect width="${width}" height="${height}" rx="1.5"/>
      <rect x="3" y="3" width="${(width - 9) / 2}" height="${height / 5}" rx="2"/>
      <rect x="${width / 2 + 1.5}" y="3" width="${(width - 9) / 2}" height="${height / 5}" rx="2"/>
      <path d="M1 ${height / 4 + 2}H${width - 1}M1 ${height / 4 + 6}H${width - 1}"/>
    </g>`;

  const windowLine = (x, y, length, angle = 0) => `
    <g transform="translate(${x} ${y}) rotate(${angle})" class="fp-window">
      <path d="M0 -2H${length}V2H0ZM${length / 2} -2V2"/>
    </g>`;

  const drawing = `
    <svg class="fp-drawing" viewBox="0 0 940 640" role="img" aria-labelledby="fp-svg-title fp-svg-desc">
      <title id="fp-svg-title">План дома у воды</title>
      <desc id="fp-svg-desc">Со стороны озера расположены гостиная-кухня и открытая терраса. В правом крыле находятся две спальни, кабинет и ванная. Хозяйственные помещения расположены со стороны главного входа.</desc>
      <defs>
        <pattern id="fp-paving" width="60" height="52" patternUnits="userSpaceOnUse"><path d="M0 0H60M0 26H60M15 0V26M45 26V52" fill="none" stroke="#a3a18e" stroke-width=".9"/></pattern>
        <pattern id="fp-tile" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 14V0H14" fill="none" stroke="#a7a69a" stroke-width=".6"/></pattern>
      </defs>
      <g class="fp-dim" aria-hidden="true">
        <path d="M74 66V40M714 66V40M67 48H722M69 53l10-10M709 53l10-10"/>
        <text x="395" y="41" text-anchor="middle">16,0 м</text>
        <path d="M888 180h22m-22 372h22M903 173v386m-4-375 8-8m-8 380 8-8"/>
        <text transform="translate(917 366)rotate(-90)" text-anchor="middle">9,3 м</text>
        <path d="M74 564v36m800-36v36M66 587h816m-812 4 8-8m792 8 8-8"/>
        <rect x="443" y="578" width="62" height="19" class="fp-paper"/>
        <text x="474" y="591" text-anchor="middle">20,0 м</text>
      </g>
      <g class="fp-zones">
        <rect data-zone="deck" x="74" y="60" width="640" height="120" />
        <rect data-zone="living" x="74" y="180" width="474" height="209" />
        <rect data-zone="service" x="74" y="389" width="474" height="163" />
        <rect data-zone="private" x="548" y="180" width="326" height="372" />
      </g>
      <g class="fp-details" aria-hidden="true">
        <path d="M74 180V60h640v120Z" fill="url(#fp-paving)" stroke="#858778" stroke-width="1.7"/>
        <path d="M98 60v-7h126v7m-126-7v-6h126v6" stroke-width="1"/>
        <g transform="translate(305 112) rotate(6)"><rect width="66" height="22" rx="3"/><path d="M15 0v22"/><rect x="1" y="31" width="65" height="22" rx="3"/><path d="M16 31v22"/></g>
        <circle cx="395" cy="142" r="13"/>
        <g transform="translate(505 119)"><rect x="-24" y="-13" width="48" height="26" rx="9"/><path d="M-14-17v-6H0v6m4 0v-6h14v6m-32 34v6H0v-6m4 0v6h14v-6"/></g>
        <rect x="100" y="220" width="177" height="126" rx="2" stroke-dasharray="2 3" />
        <g transform="translate(110 230)"><rect width="30" height="99" rx="3"/><rect width="24" height="93" x="4" y="3" rx="2"/><path d="M7 5v88m0-60h20m-20 30h20"/></g>
        <rect x="165" y="253" width="66" height="34" rx="14" transform="rotate(-8 198 270)"/>
        <g transform="translate(241 292) rotate(16)"><rect width="27" height="32" rx="5"/><path d="M4 3v23h19V3"/></g>
        <circle cx="160" cy="307" r="10"/><circle cx="160" cy="307" r="7"/>
        <g transform="translate(377 231)"><rect x="0" y="0" width="107" height="42" rx="17"/><path d="M10-4v-9h19v9m15 0v-9h19v9m15 0v-9h19v9M10 46v9h19v-9m15 0v9h19v-9m15 0v9h19v-9"/></g>
        <path d="M84 360h215v23H84ZM121 360v23m48-23v23m91-23v23"/>
        <rect x="179" y="364" width="29" height="15" rx="3"/><path d="M198 366v11"/>
        <g><circle cx="264" cy="367" r="3"/><circle cx="273" cy="367" r="3"/><circle cx="264" cy="376" r="3"/><circle cx="273" cy="376" r="3"/></g>
        <rect x="342" y="324" width="125" height="30" rx="2"/><path d="M346 329h117"/>
        <circle cx="371" cy="360" r="5"/><circle cx="402" cy="360" r="5"/><circle cx="433" cy="360" r="5"/>
        <path d="M78 436h123v112H78ZM205 436h98v112h-98Z" fill="url(#fp-tile)" stroke="none"/>
        <path d="M82 449h26v87H82m0-43h26"/><circle cx="95" cy="472" r="8"/><circle cx="95" cy="516" r="8"/>
        <rect x="209" y="518" width="28" height="27" rx="2"/><ellipse cx="223" cy="531" rx="9" ry="6"/>
        <path d="M266 541h25v-5h-25zm4-5v-8a8.5 8.5 0 0 1 17 0v8"/>
        <path d="M311 546v-86h20v86m-19-83 18 18-18 17 18 17-18 17"/>
        <path d="M473 441h66v16h-66Zm50 20h16v78h-16Zm-50 67h46v12h-46Z"/>
        ${bed(642, 190, 65, 87)}${bed(649, 446, 78, 99)}
        <g transform="translate(766 189)"><rect width="83" height="30" rx="1"/><path d="M24 7h30v5H24zm8 10h14m-7-5v5"/><rect x="57" y="12" width="12" height="13" rx="1"/><rect x="25" y="34" width="27" height="25" rx="8"/><path d="M26 54q12 8 25 0"/></g>
        <path d="M613 189h16v16h-16Zm102 0h16v16h-16ZM631 530h14v14h-14Zm101 0h14v14h-14Z"/>
        <path d="M610 290h44v23h-44Zm143 0h38v23h-38Z"/>
        <path d="M792 371h77v176h-77Z" fill="url(#fp-tile)" stroke="none"/>
        <rect x="801" y="472" width="56" height="64" rx="5"/><rect x="806" y="477" width="46" height="54" rx="10"/>
        <rect x="836" y="382" width="24" height="42" rx="2"/><ellipse cx="848" cy="402" rx="7" ry="14"/>
      </g>
      <g class="fp-windows" aria-hidden="true">
        ${windowLine(97,180,185)}${windowLine(314,180,196)}${windowLine(626,180,92)}${windowLine(757,180,100)}
        ${windowLine(74,225,112,90)}${windowLine(874,226,76,90)}${windowLine(874,416,46,90)}
        ${windowLine(117,552,62)}${windowLine(245,552,35)}${windowLine(638,552,92)}
      </g>
      <g class="fp-walls" aria-hidden="true">
        <path d="M74 225v-45h23m185 0h32m196 0h116m92 0h39m100 0h17v46m0 76v114m0 46v90H730m-92 0H411m-47 0h-84m-35 0h-66m-62 0H74V337"/>
        <path d="M548 180v124m0 39v57m0 39v113M74 389h244m79 0h151M74 434h61m35 0h78m34 0h22m-101 0v118m101-118v118m157-163v45m0 39v79"/>
        <path d="M605 180v139h61m35 0h100m35 0h38m-132-139v139M605 365v36m0 39v112m0-187h269m-87 0v51m0 35v101"/>
      </g>
      <g class="fp-doors" aria-hidden="true">
        <path d="M364 552v-47a47 47 0 0 1 47 47M548 343h39a39 39 0 0 0-39-39m0 135h39a39 39 0 0 0-39-39"/>
        <path d="M135 434v35a35 35 0 0 0 35-35m78 0v34a34 34 0 0 0 34-34m179 0h39a39 39 0 0 1-39 39"/>
        <path d="M666 319v-35a35 35 0 0 1 35 35m100 0v-35a35 35 0 0 1 35 35M605 401h39a39 39 0 0 1-39 39m182-24h35a35 35 0 0 1-35 35"/>
      </g>
      <g class="fp-direction" aria-hidden="true">
        <text x="74" y="33">Сторона озера</text><path d="M853 110V70m0 0-5 12m5-12 5 12"/><text x="853" y="58" text-anchor="middle">С</text>
        <path d="M384 569l-4 7h8z" fill="currentColor"/><text x="405" y="574">Вход</text>
      </g>
    </svg>`;

  function mountPlan() {
    const root = document.getElementById('floorplan');
    if (!root || root.querySelector('.fp-layout')) return;

    root.innerHTML = `<div class="fp-layout">
      <div class="fp-map">${drawing}</div>
      <div class="fp-key">
        <div class="fp-total"><span>Внутренняя площадь</span><strong>186 <small>м²</small></strong></div>
        <div class="fp-list">${rooms.map(room => `<div class="fp-item">
          <button type="button" class="fp-button" data-room="${room.id}" aria-expanded="false" aria-controls="fp-note-${room.id}">
            <span class="fp-swatch" aria-hidden="true"></span><span class="fp-name">${room.name}</span><span class="fp-area">${room.area} м²</span>
          </button>
          <p class="fp-note" id="fp-note-${room.id}" hidden>${room.description}</p>
        </div>`).join('')}</div>
      </div>
    </div>`;

    const buttons = [...root.querySelectorAll('[data-room]')];
    const zones = [...root.querySelectorAll('[data-zone]')];
    function selectRoom(id) {
      buttons.forEach(button => {
        const selected = id === button.dataset.room;
        button.setAttribute('aria-expanded', String(selected));
        root.querySelector('#' + button.getAttribute('aria-controls')).hidden = !selected;
      });
      zones.forEach(zone => zone.classList.toggle('is-chosen', zone.dataset.zone === id));
    }
    buttons.forEach(button => button.addEventListener('click', () => selectRoom(button.dataset.room)));
    zones.forEach(zone => zone.addEventListener('click', () => selectRoom(zone.dataset.zone)));
    selectRoom(rooms[0].id);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountPlan, { once: true });
  } else {
    mountPlan();
  }
})();
