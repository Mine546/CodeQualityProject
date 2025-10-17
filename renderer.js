window.api.receive('init-data', (args) => {
  // Settings
  document.getElementById('version').innerHTML = args[0]
  document.getElementById('theme').value = args[1]
  document.getElementById('language').value = args[2]
  document.getElementById('city').value = args[3]
  document.getElementById('date-h').innerHTML = args[4]
  document.getElementById('timings-table').innerHTML = args[5]
  document.getElementById('calculation').value = args[6]
  customMethod(args[6])
  document.getElementById('checkImsak').checked = args[7]
  document.getElementById('checkSunrise').checked = args[8]
  document.getElementById('checkMidnight').checked = args[9]
  if (args[10]) {
    document.getElementById('tuneImsak').value = args[10].imsak
    document.getElementById('tuneFajr').value = args[10].fajr
    document.getElementById('tuneSunrise').value = args[10].sunrise
    document.getElementById('tuneDhuhr').value = args[10].dhuhr
    document.getElementById('tuneAsr').value = args[10].asr
    document.getElementById('tuneMaghrib').value = args[10].maghrib
    document.getElementById('tuneIsha').value = args[10].isha
    document.getElementById('tuneMidnight').value = args[10].midnight
  }
  if (args[11] === '0') {
    document.getElementById('midnightStd').checked = true
    document.getElementById('midnightJafari').checked = false
  } else {
    document.getElementById('midnightStd').checked = false
    document.getElementById('midnightJafari').checked = true
  }

  // Language (i18n) - onload
  function loadTranslations () {
    const translatabeElem = document.querySelectorAll('[data-i18n]')
    const keys = []
    for (let i = 0; i < translatabeElem.length; i++) {
      keys.push(translatabeElem[i].getAttribute('data-i18n'))
    }

    window.api.loadTranslations(keys).then((values) => {
      translatabeElem.forEach((elem, i) => {
        elem.innerHTML = values[i]
      })
    })
  }
  loadTranslations()
})

const getDateTime = () => {
  const dateOpts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
  const timeOpts = { hour: '2-digit', minute: '2-digit' }
  const language = navigator.language
  const dateTimeNow = new Date()

  const dateLocale = dateTimeNow.toLocaleDateString(language, dateOpts)
  const timeLocale = dateTimeNow.toLocaleTimeString(language, timeOpts)

  document.getElementById('date-g').innerHTML = dateLocale
  document.getElementById('clock').innerHTML = timeLocale
}
setInterval(getDateTime, 1000)

const getNextPrayer = () => {
  const today = new Date()
  const timeString = today.toTimeString().substr(0, 8)  // HH:MM:SS
  const pNames = document.getElementsByClassName('p-name')
  const pTimes = document.getElementsByClassName('p-time')
  const pPrayer = document.querySelectorAll('.p-name, iframe[data-i18n]')

  for (let i = 0; i < pTimes.length; i++) {
    const t = pTimes[i].innerHTML
    const prayer = pPrayer[i].getAttribute('data-i18n') ? pPrayer[i].getAttribute('data-i18n').split('.')[1] : null
    const todayDate = new Date().toJSON().slice(0, 10).replace(/-/g, '/') // today = YYYY/MM/DD

    // remove focus safely if element exists
    const row = document.getElementsByClassName('row')[i]
    if (row) row.classList.remove('row-focus')

    if (timeString < t) {
      const start = new Date(todayDate + ' ' + t)
      const end = new Date(todayDate + ' ' + timeString)

      diffTime(start, end)
      document.querySelector('.content .next-prayer').innerHTML = pNames[i].innerHTML
      if (row) row.classList.add('row-focus')

      window.api.send('setPrayerTray', [pNames[i].innerHTML, pTimes[i].innerHTML])
      break
    } else if (prayer === 'Midnight' && t >= '00:00' && t < '01:00') {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const tomorrowJSON = tomorrow.toJSON().slice(0, 10).replace(/-/g, '/')
      const start = new Date(tomorrowJSON + ' ' + t)
      const end = new Date(todayDate + ' ' + timeString)

      diffTime(start, end)
      document.querySelector('.content .next-prayer').innerHTML = pNames[i].innerHTML
      if (row) row.classList.add('row-focus')

      window.api.send('setPrayerTray', [pNames[i].innerHTML, pTimes[i].innerHTML])
      break
    } else if (timeString === (t + ':00') && prayer !== 'Imsak' && prayer !== 'Sunrise' && prayer !== 'Midnight') {
      window.api.send('notification', [pNames[i].innerHTML])
      break
    }
  }

  function diffTime (start, end) {
    const diff = Math.abs(Math.round((end.getTime() - start.getTime()) / 60000))
    const diffHour = Math.floor(diff / 60)
    const diffMinutes = diff % 60

    const tNote = document.querySelector('.content .t-note')
    if (diffHour >= 1) {
      tNote.innerHTML = diffHour + ' h ' + diffMinutes + ' min left'
    } else {
      tNote.innerHTML = diffMinutes + ' min left'
    }
  }

  // If midnight (00:00), get the next table of timings
  if (timeString === '00:00:00') {
    window.api.send('getNewTimingsTable')
  }
}

setInterval(() => {
  if (!document.body.classList.contains('custom-mode')) {
    getNextPrayer()
  }
}, 1000)

// Update the timings table at midnight (00:00)
window.api.receive('setNewTimingsTable', (args) => {
  document.getElementById('date-h').innerHTML = args[0]
  // only update timings table if not in custom mode
  if (!document.body.classList.contains('custom-mode')) {
    document.getElementById('timings-table').innerHTML = args[1]
  }
})

document.getElementById('nav-icon').addEventListener('click', () => {
  toggleSettings()
  window.api.send('settings')
})

document.getElementById('theme').addEventListener('change', () => {
  const theme = document.getElementById('theme').value
  window.api.toggleTheme(theme)
  toggleSettings()
  window.api.send('settings')
})

document.getElementById('language').addEventListener('change', () => {
  const language = document.getElementById('language').value
  const translatabeElem = document.querySelectorAll('[data-i18n]')

  const keys = []
  for (let i = 0; i < translatabeElem.length; i++) {
    keys.push(translatabeElem[i].getAttribute('data-i18n'))
  }

  window.api.toggleLanguage([language, keys]).then((values) => {
    translatabeElem.forEach((elem, i) => {
      elem.innerHTML = values[i]
    })
    toggleSettings()
    window.api.send('settings')
  })
})

const toggleSettings = () => {
  const settings = document.querySelector('#settings .content')
  if (settings.classList.contains('hidden')) {
    document.getElementById('main').style.height = '110px'
    visibleOrHidden('#main .content', 'hidden')
    visibleOrHidden('#details', 'hidden')
    visibleOrHidden('#settings .content', 'visible')
    document.getElementById('settings').style.height = 'auto'
    document.getElementById('nav-icon').className = 'open'
  } else {
    document.getElementById('main').style.height = '180px'
    visibleOrHidden('#main .content', 'visible')
    visibleOrHidden('#details', 'visible')
    document.getElementById('settings').style.height = '0'
    visibleOrHidden('#settings .content', 'hidden')
    document.getElementById('nav-icon').classList.remove('open')
  }
}

function visibleOrHidden (querry, visibility) {
  const x = document.querySelector(querry)
  if (x.classList.contains('visible')) {
    x.classList.remove('visible')
    x.classList.add('hidden')
  } else if (x.classList.contains('hidden')) {
    x.classList.remove('hidden')
    x.classList.add('visible')
  } else {
    x.classList.add(visibility)
  }
}

// geolocation & customMethod & apply button sections unchanged
// ------- DOMContentLoaded: wiring for settings + custom times --------
document.addEventListener('DOMContentLoaded', async () => {
  const timingModeSelect = document.getElementById('timingMode')
  const detailsSection = document.getElementById('details')
  const settingsContent = document.querySelector('#settings .content')
  const createButton = document.getElementById('createCustomTime')
  const listContainer = document.getElementById('customTimesList')

  // load custom times to populate the Settings UI
  loadCustomTimes()
  const lastMode = await window.api.getCustomMode()

  if (lastMode) {
    timingModeSelect.value = 'custom'
    document.body.classList.add('custom-mode')
    await renderCustomTimesTable()
    await updateNextCustomTime()
  } else {
    timingModeSelect.value = 'default'
  }

  const switchToCustomUI = () => {
    detailsSection.classList.add('hidden') // hide default details UI while settings visible
    // main display will be controlled by renderCustomTimesTable when mode is custom
  }

  const switchToDefaultUI = () => {
    detailsSection.classList.remove('hidden')
  }

  function updateBodyMode(isCustom) {
    if (isCustom) {
      document.body.classList.add('custom-mode')
      // Hide Hijri date but keep Gregorian
      document.getElementById('date-h').style.display = 'none'
    } else {
      document.body.classList.remove('custom-mode')
      document.getElementById('date-h').style.display = ''
    }
  }

  // When the timingMode select changes, update behavior
  timingModeSelect.addEventListener('change', async () => {
    const isCustom = timingModeSelect.value === 'custom'

    window.api.send('setCustomMode', isCustom)

    updateBodyMode(isCustom)
    if (isCustom) {
      await renderCustomTimesTable()
      updateNextCustomTime()
    } else {
      window.api.send('settings') // close settings to apply
    }
  })

  // create button is in Settings — creation allowed only here
  createButton.addEventListener('click', async () => {
    const item = document.createElement('div')
    item.classList.add('form-item')
    item.innerHTML = `
      <input type="text" placeholder="Name (e.g. Study)" class="customName" />
      <input type="time" class="customTime" />
      <button class="removeCustomTime">✖</button>
    `
    listContainer.appendChild(item)

    item.querySelector('.removeCustomTime').addEventListener('click', async () => {
      item.remove()
      await saveCustomTimes()

      // If we're in custom mode, refresh the main display immediately
      if (document.body.classList.contains('custom-mode')) {
        await renderCustomTimesTable()
        await updateNextCustomTime()
      }
    })


    item.addEventListener('input', async () => {
      await saveCustomTimes()
      updateNextCustomTime()
    })

    await saveCustomTimes()
    updateNextCustomTime()
  })

  async function updateNextCustomTime() {
    const customTimes = await window.api.getCustomTimes()
    const nextPrayerElem = document.querySelector('.content .next-prayer')
    const tNoteElem = document.querySelector('.content .t-note')

    // Clear highlights first
    const rows = document.querySelectorAll('#timings-table .row')
    rows.forEach(r => r.classList.remove('row-focus'))

    if (!customTimes || customTimes.length === 0) {
      if (nextPrayerElem) nextPrayerElem.textContent = 'No custom times'
      if (tNoteElem) tNoteElem.textContent = ''
      return
    }

    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    // Trigger notification if current time matches a custom time exactly (HH:MM)
    const nowStr = now.toTimeString().slice(0, 5)
    const match = customTimes.find(t => t.time === nowStr)
    if (match) {
      window.api.send('notification', [`${match.name} — ${match.time}`])
    }

    // Sort times
    const parsedTimes = customTimes
      .map(t => ({
        ...t,
        totalMinutes: parseInt(t.time.split(':')[0]) * 60 + parseInt(t.time.split(':')[1])
      }))
      .sort((a, b) => a.totalMinutes - b.totalMinutes)

    // Find next upcoming time
    let next = parsedTimes.find(t => t.totalMinutes > currentMinutes)
    if (!next) next = parsedTimes[0] // wrap to tomorrow

    // Update header
    if (nextPrayerElem) nextPrayerElem.textContent = next.name

    // Countdown
    let diffMin = next.totalMinutes - currentMinutes
    if (diffMin < 0) diffMin += 24 * 60 // next day
    const diffHour = Math.floor(diffMin / 60)
    const diffMinutes = diffMin % 60
    if (tNoteElem)
      tNoteElem.textContent =
        diffHour >= 1 ? `${diffHour} h ${diffMinutes} min left` : `${diffMinutes} min left`

    // Highlight matching row (match time value instead of name for reliability)
    const pTimes = document.querySelectorAll('#timings-table .p-time')
    for (let i = 0; i < pTimes.length; i++) {
      const row = pTimes[i].closest('.row')
      if (pTimes[i].textContent.trim() === next.time) {
        row.classList.add('row-focus')
        break
      }
    }
  }



  // Render custom times into the main timings table (same structure as prayer times)
  async function renderCustomTimesTable() {
    const customTimes = await window.api.getCustomTimes()
    const tableContainer = document.getElementById('timings-table')

    if (!customTimes || customTimes.length === 0) {
      tableContainer.innerHTML = `<div class="row"><div class="p-name column">No custom times set</div></div>`
      return
    }

    let tTable = ''
    customTimes.forEach(t => {
      if (t.time) {
        tTable += `
          <div class="row">
            <div class="p-name column">${t.name || 'Untitled'}</div>
            <div class="p-time column">${t.time}</div>
          </div>
        `
      }
    })

    tableContainer.innerHTML = tTable
  }

  // input listener to update next custom time in realtime when editing in settings
  document.addEventListener('input', (e) => {
    if (document.body.classList.contains('custom-mode') &&
        (e.target.classList.contains('customName') || e.target.classList.contains('customTime'))) {
      updateNextCustomTime()
      renderCustomTimesTable()
    }
  })

  // On startup, check current timingMode (init)
  const isCustomInit = timingModeSelect.value === 'custom'
  updateBodyMode(isCustomInit)
  if (isCustomInit) {
    // Ensure the main screen shows the custom table
    renderCustomTimesTable().then(() => {
      updateNextCustomTime()
    })
  }

  // periodic check for next custom time (every minute)
  setInterval(() => {
    if (document.body.classList.contains('custom-mode')) {
      updateNextCustomTime()
    }
  }, 60000)
}) // end DOMContentLoaded

// Save/load custom times functions
async function saveCustomTimes() {
  const formItems = Array.from(document.querySelectorAll('#customTimesList .form-item'))
  const newTimes = formItems
    .map(item => ({
      name: item.querySelector('.customName').value.trim() || 'Untitled',
      time: item.querySelector('.customTime').value
    }))
    .filter(t => t.time)

  newTimes.sort((a, b) => {
    const [ha, ma] = a.time.split(':').map(Number)
    const [hb, mb] = b.time.split(':').map(Number)
    return ha === hb ? ma - mb : ha - hb
  })

  await window.api.setCustomTimes(newTimes)

  if (document.body.classList.contains('custom-mode')) {
    await renderCustomTimesTable()
    await updateNextCustomTime()
  }
}

async function loadCustomTimes() {
  const savedTimes = await window.api.getCustomTimes()
  if (!savedTimes || savedTimes.length === 0) return
  const listContainer = document.getElementById('customTimesList')
  listContainer.innerHTML = ''

  savedTimes.forEach(t => {
    const item = document.createElement('div')
    item.classList.add('form-item')
    item.innerHTML = `
      <input type="text" value="${t.name}" class="customName" />
      <input type="time" value="${t.time}" class="customTime" />
      <button class="removeCustomTime">✖</button>
    `
    listContainer.appendChild(item)

    item.querySelector('.removeCustomTime').addEventListener('click', async () => {
      item.remove()
      await saveCustomTimes()
      await renderCustomTimesTable()
      await updateNextCustomTime()
    })

    item.addEventListener('input', async () => {
      await saveCustomTimes()
      await updateNextCustomTime()
    })
  })

  await updateNextCustomTime()
}

