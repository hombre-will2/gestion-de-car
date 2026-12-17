import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  BusFront, ChevronLeft, ChevronRight, CreditCard, Download, LayoutDashboard,
  LogOut, MapPin, Plus, QrCode, ScanLine, WalletCards, Wifi, WifiOff,
  CheckCircle2, XCircle, Clock3, ReceiptText, Users, CarFront, UserRound,
  ShieldCheck, RefreshCw, MoreHorizontal
} from 'lucide-react'
import './styles.css'

const seedUsers = [
  { id: 1, name: 'Awa Koné', phone: '0700000001', status: 'Actif', line: 'Yopougon - Plateau', car: 'CI-4525', end: '17 Jan 2027', mode: 'Wave', mounted: true },
  { id: 2, name: 'Jean Mensah', phone: '0700000002', status: 'En attente', line: 'Cocody - Adjamé', car: 'CI-2281', end: '-', mode: '-', mounted: false },
  { id: 3, name: 'Mariam Touré', phone: '0700000003', status: 'Actif', line: 'Yopougon - Plateau', car: 'CI-4525', end: '24 Jan 2027', mode: 'MTN MoMo', mounted: false },
]

function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial } catch { return initial }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, setValue]
}

function App() {
  const [session, setSession] = useStored('gdc-session', null)
  const [online, setOnline] = useState(navigator.onLine)
  const [route, setRoute] = useStored('gdc-route', 'app')
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  const logout = () => { setSession(null); setRoute('app') }
  if (!session) return <Login onLogin={setSession}/>

  return (
    <div className="app">
      {!online && <div className="offline"><WifiOff size={16}/> Hors ligne — vos actions sont conservées</div>}
      <Topbar session={session} online={online} logout={logout}/>
      {session.role === 'passager' && (route === 'payment' ? <Payment onBack={() => setRoute('app')}/> : <Passenger onPay={() => setRoute('payment')}/>)}
      {session.role === 'manager' && <Manager/>}
      {session.role === 'chauffeur' && <Driver/>}
      {session.role === 'admin' && <Admin/>}
    </div>
  )
}

function Login({ onLogin }) {
  const [teamMode, setTeamMode] = useState(false)
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [googleReady, setGoogleReady] = useState(false)
  const [teamError, setTeamError] = useState('')
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (teamMode || !googleClientId || window.google?.accounts?.id) {
      setGoogleReady(Boolean(window.google?.accounts?.id))
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => setGoogleReady(true)
    document.head.appendChild(script)
  }, [teamMode, googleClientId])

  useEffect(() => {
    if (!googleReady || !googleClientId || teamMode) return
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => {
        const payload = JSON.parse(atob(credential.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))
        onLogin({ name: payload.name || 'Passager', role: 'passager', email: payload.email, picture: payload.picture })
      }
    })
    window.google.accounts.id.renderButton(document.getElementById('google-signin'), {
      theme: 'outline', size: 'large', width: 360, text: 'continue_with', shape: 'pill', locale: 'fr'
    })
  }, [googleReady, googleClientId, teamMode, onLogin])

  const googleDemo = () => onLogin({ name: 'Awa Koné', role: 'passager', email: 'awa.kone@gmail.com' })
  const teamSubmit = () => {
    let accounts
    try { accounts = JSON.parse(localStorage.getItem('gdc-team-accounts')) } catch { accounts = null }
    const account = (accounts || [{ id: 1, name: 'Mme Touré', phone: '0700000010', pin: '0000', role: 'admin', active: true }])
      .find(a => a.active !== false && a.phone === phone && a.pin === pin)
    if (!account) { setTeamError('Accès refusé ou compte désactivé.'); return }
    onLogin({ name: account.name, role: account.role })
  }
  return (
    <main className="login">
      <div className="login-hero">
        <div className="brand-icon"><BusFront/></div>
        <h1>GESTION DE CAR</h1>
        <p>Abidjan • Côte d’Ivoire</p>
      </div>
      <section className="login-card">
        {!teamMode ? <>
          <h2>Connexion passager</h2>
          <p className="login-copy">Connectez-vous avec votre compte Google pour accéder à votre abonnement.</p>
          {googleClientId ? <div id="google-signin" className="google-signin"/> : (
            <button className="google-button" onClick={googleDemo}>
              <span className="google-g">G</span> Continuer avec Google
            </button>
          )}
          {!googleClientId && <p className="form-note">Mode démonstration Google — configurez VITE_GOOGLE_CLIENT_ID pour l’authentification réelle.</p>}
          <button className="team-link" onClick={() => setTeamMode(true)}>Accès équipe / administration</button>
        </> : <>
          <button className="back" onClick={() => { setTeamMode(false); setTeamError('') }}><ChevronLeft/> Retour</button>
          <h2>Accès équipe</h2>
          <p className="login-copy">Compte créé et géré par l’administrateur.</p>
          <label>Numéro attribué</label>
          <input inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+225 07 00 00 00 00"/>
          <label>Code PIN à 4 chiffres</label>
          <input className="pin" type="password" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g,''))} placeholder="••••"/>
          {teamError && <p className="team-error">{teamError}</p>}
          <button className="primary wide" disabled={pin.length !== 4} onClick={teamSubmit}>Se connecter <ChevronRight/></button>
        </>}
      </section>
    </main>
  )
}

function Topbar({ session, online, logout }) {
  const titles = { passager: 'Mon abonnement', manager: 'Manager du car', chauffeur: 'Mon chauffeur', admin: 'Administration' }
  return (
    <header className="topbar">
      <div className="top-title"><div className="mini-brand"><BusFront/></div><div><strong>{titles[session.role]}</strong><small>{online ? 'En ligne' : 'Hors ligne'}</small></div></div>
      <button className="icon-button" onClick={logout} aria-label="Se déconnecter"><LogOut/></button>
    </header>
  )
}

function Passenger({ onPay }) {
  const [attendance, setAttendance] = useStored('gdc-attendance', 'present')
  const [stop, setStop] = useStored('gdc-stop', 'Adjamé')
  const [signalSent, setSignalSent] = useStored('gdc-stop-signal', false)
  const signalStop = () => {
    setSignalSent(true)
    localStorage.setItem('gdc-stop-signal-data', JSON.stringify({ stop, attendance, at: new Date().toISOString() }))
  }
  return (
    <main className="page passenger">
      <section className="status-card">
        <div><small>Votre statut</small><strong><CheckCircle2/> ACTIF</strong></div>
        <MapPin/>
      </section>
      <section className="map-section">
        <div className="map-heading">
          <div><small>Votre ligne</small><h2>Yopougon — Plateau</h2></div>
          <span><span className="live-dot"/> En route</span>
        </div>
        <LiveMap/>
        <div className="map-footer"><MapPin/> Car CI-4525 <b id="bus-eta">• À 8 min</b></div>
      </section>
      <section className="card passenger-actions">
        <h3>Mon trajet aujourd’hui</h3>
        <div className="attendance-actions">
          <button className={attendance === 'present' ? 'active present' : ''} onClick={() => setAttendance('present')}><CheckCircle2/> Présent</button>
          <button className={attendance === 'absent' ? 'active absent' : ''} onClick={() => setAttendance('absent')}><XCircle/> Absent</button>
        </div>
        <label>Mon arrêt</label>
        <select value={stop} onChange={e => { setStop(e.target.value); setSignalSent(false) }}>
          <option>Yopougon Selmer</option>
          <option>Adjamé</option>
          <option>Marché d’Adjamé</option>
          <option>Plateau</option>
        </select>
        <button className="secondary wide" onClick={signalStop}>{signalSent ? <><CheckCircle2/> Arrêt signalé</> : <><MapPin/> Signaler mon arrêt</>}</button>
        {signalSent && <p className="signal-confirmation">Le manager est informé : {stop} • {attendance === 'present' ? 'Présent' : 'Absent'}.</p>}
      </section>
      <section className="card">
        <h3>Mon abonnement</h3>
        <Info icon={<MapPin/>} label="Ligne" value="Yopougon - Plateau"/>
        <Info icon={<BusFront/>} label="Mon car" value="CI-4525 • 52 places"/>
        <Info icon={<Clock3/>} label="Actif jusqu’au" value="17 Janvier 2027"/>
      </section>
      <button className="primary wide" onClick={onPay}><CreditCard/> Payer mon abonnement</button>
      <section className="card">
        <h3>Historique des paiements</h3>
        <PaymentLine provider="Wave" date="17 Déc. 2026" amount="15 000 FCFA"/>
        <PaymentLine provider="Cash • M. Soro" date="17 Nov. 2026" amount="15 000 FCFA"/>
      </section>
    </main>
  )
}

function LiveMap() {
  const containerRef = React.useRef(null)

  useEffect(() => {
    if (!containerRef.current) return

    const map = L.map(containerRef.current, { zoomControl: false, attributionControl: true })
      .setView([5.327, -4.055], 13)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)

    const waypoints = [
      [5.3398, -4.0920],
      [5.3375, -4.0830],
      [5.3345, -4.0740],
      [5.3312, -4.0640],
      [5.3278, -4.0535],
      [5.3248, -4.0435],
      [5.3215, -4.0335],
      [5.3193, -4.0218]
    ]
    let frame
    let bus
    let cancelled = false

    const startBusAnimation = route => {
      const stopIcon = L.divIcon({
        className: 'route-stop',
        html: '<span></span>',
        iconSize: [18,18],
        iconAnchor: [9,9]
      })
      L.marker(route[0], { icon: stopIcon }).addTo(map).bindTooltip('Yopougon', { permanent: true, direction: 'top', offset: [0,-8] })
      L.marker(route[route.length - 1], { icon: stopIcon }).addTo(map).bindTooltip('Plateau', { permanent: true, direction: 'top', offset: [0,-8] })

      L.polyline(route, { color: '#cbd5e1', weight: 9, opacity: .95, lineCap: 'round', lineJoin: 'round' }).addTo(map)
      L.polyline(route, { color: '#0e9a5a', weight: 5, opacity: .95, lineCap: 'round', lineJoin: 'round' }).addTo(map)
      map.fitBounds(L.polyline(route).getBounds(), { padding: [24,24] })

      const busIcon = L.divIcon({
        className: 'moving-bus',
        html: '<div class="bus-pulse"></div><div class="bus-marker"><span></span></div>',
        iconSize: [48,48],
        iconAnchor: [24,24]
      })
      bus = L.marker(route[0], { icon: busIcon, zIndexOffset: 1000 }).addTo(map)

      const segments = route.slice(1).map((point, i) => ({
        from: route[i],
        to: point,
        distance: map.distance(route[i], point)
      }))
      const totalDistance = segments.reduce((sum, segment) => sum + segment.distance, 0)
      let elapsed = 0
      let last = performance.now()
      const speed = 9500
      const animate = now => {
        const delta = now - last
        last = now
        elapsed = (elapsed + delta * speed / 1000) % (totalDistance + 1)
        let travelled = elapsed
        let segment = segments[0]
        for (const candidate of segments) {
          if (travelled <= candidate.distance) { segment = candidate; break }
          travelled -= candidate.distance
        }
        const ratio = segment.distance ? travelled / segment.distance : 0
        const lat = segment.from[0] + (segment.to[0] - segment.from[0]) * ratio
        const lng = segment.from[1] + (segment.to[1] - segment.from[1]) * ratio
        bus.setLatLng([lat, lng])
        const remaining = Math.max(1, Math.round((totalDistance - elapsed) / 250))
        const etaNode = document.getElementById('bus-eta')
        if (etaNode) etaNode.textContent = `• À ${remaining} min`
        frame = requestAnimationFrame(animate)
      }
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (!reduceMotion) frame = requestAnimationFrame(animate)
    }

    const coordinates = waypoints.map(([lat,lng]) => `${lng},${lat}`).join(';')
    fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`)
      .then(response => response.json())
      .then(data => {
        if (cancelled || data.code !== 'Ok') throw new Error('Route indisponible')
        const route = data.routes[0].geometry.coordinates.map(([lng,lat]) => [lat,lng])
        startBusAnimation(route)
      })
      .catch(() => {
        if (cancelled) return
        const notice = L.control({ position: 'topright' })
        notice.onAdd = () => {
          const element = L.DomUtil.create('div', 'route-error')
          element.textContent = 'Trajet routier indisponible'
          return element
        }
        notice.addTo(map)
      })

    const locate = L.control({ position: 'topleft' })
    locate.onAdd = () => {
      const button = L.DomUtil.create('button', 'locate-button')
      button.type = 'button'
      button.title = 'Me localiser'
      button.innerHTML = '⌖'
      L.DomEvent.disableClickPropagation(button)
      button.onclick = () => {
        if (!navigator.geolocation) return
        navigator.geolocation.getCurrentPosition(position => {
          map.flyTo([position.coords.latitude, position.coords.longitude], 15, { duration: 1.2 })
          L.circleMarker([position.coords.latitude, position.coords.longitude], {
            radius: 8, fillColor:'#3b82f6', fillOpacity:.9, color:'white', weight:3
          }).addTo(map).bindPopup('Votre position')
        })
      }
      return button
    }
    locate.addTo(map)
    map.invalidateSize()

    return () => {
      cancelled = true
      if (frame) cancelAnimationFrame(frame)
      map.remove()
    }
  }, [])

  return <div ref={containerRef} className="live-map" aria-label="Carte dynamique de la ligne Yopougon - Plateau"/>
}

function Info({ icon, label, value }) {
  return <div className="info-row"><span>{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>
}

function PaymentLine({ provider, date, amount }) {
  return <div className="payment-line"><span className="paid"><CheckCircle2/></span><div><strong>{provider}</strong><small>{date}</small></div><b>{amount}</b></div>
}

function Payment({ onBack }) {
  const [method, setMethod] = useState('')
  const [pin, setPin] = useState('')
  const [done, setDone] = useState(false)
  if (done) return (
    <main className="page"><section className="success"><CheckCircle2/><h1>Paiement enregistré</h1><p>Votre abonnement est actif jusqu’au 17 Janvier 2027.</p><button className="primary wide" onClick={onBack}>Voir mon QR</button></section></main>
  )
  return (
    <main className="page">
      <button className="back" onClick={onBack}><ChevronLeft/> Retour</button>
      <h1>Payer mon abonnement</h1>
      <p className="muted">Yopougon - Plateau • 15 000 FCFA</p>
      <div className="payment-options">
        <button className={method === 'mobile' ? 'selected' : ''} onClick={() => setMethod('mobile')}><span className="pay-icon mobile">W</span><div><strong>Mobile Money</strong><small>Wave, Orange, MTN</small></div><ChevronRight/></button>
        <button className={method === 'cash' ? 'selected' : ''} onClick={() => setMethod('cash')}><span className="pay-icon cash"><WalletCards/></span><div><strong>Cash au manager</strong><small>Payer dans le car</small></div><ChevronRight/></button>
      </div>
      {method && <>
        <div className="notice">{method === 'cash' ? 'Présentez-vous au manager pour encaissement.' : 'Simulation — aucun débit réel.'}</div>
        <label>PIN de confirmation</label><input className="pin" type="password" inputMode="numeric" maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g,''))}/>
        <button className="primary wide" disabled={pin.length !== 4} onClick={() => setDone(true)}>{method === 'cash' ? 'Confirmer le paiement cash' : 'Payer 15 000 FCFA'}</button>
      </>}
    </main>
  )
}

function Manager() {
  const [users, setUsers] = useStored('gdc-users', seedUsers)
  const [mode, setMode] = useState('')
  const [code, setCode] = useState('')
  const [scanResult, setScanResult] = useState(null)
  const [cashName, setCashName] = useState('')
  const [cashPin, setCashPin] = useState('')
  const [pending, setPending] = useStored('gdc-pending-sync', [])
  const scan = () => {
    const ok = code.toUpperCase() === 'GDC-ACTIF' || code.toLowerCase().includes('awa')
    setScanResult(ok ? 'ok' : 'no')
  }
  const cash = () => {
    if (!cashName || cashPin.length !== 4) return
    setUsers(list => list.map(u => u.name === cashName ? {...u,status:'Actif',end:'17 Jan 2027',mode:'Cash'} : u))
    setPending(items => [...items, { type:'cash', name:cashName, amount:15000, at:new Date().toISOString()}])
    setMode(''); setCashName(''); setCashPin('')
  }
  const mounted = users.filter(u => u.mounted).length
  return (
    <main className="page manager">
      <section className="route-card"><div><small>CAR CI-4525</small><h1>Yopougon — Plateau</h1></div><div className="count"><strong>{mounted}</strong><small>montés</small></div></section>
      {!mode && <>
        <button className="manager-action scan" onClick={() => setMode('scan')}><ScanLine/><strong>SCANNER UN PASSAGER</strong></button>
        <button className="manager-action cash" onClick={() => setMode('cash')}><WalletCards/><strong>ENCAISSER CASH</strong></button>
        <button className="sync-button" onClick={() => setPending([])}><RefreshCw/> Synchroniser {pending.length ? `(${pending.length} en attente)` : ''}</button>
      </>}
      {mode === 'scan' && <section className="action-card">
        <button className="back" onClick={() => {setMode('');setScanResult(null)}}><ChevronLeft/> Retour</button>
        <h2>Scan du QR</h2><div className="camera"><ScanLine/><p>Caméra / scan hors ligne</p></div>
        <label>Code détecté (démo)</label><input value={code} onChange={e => setCode(e.target.value)} placeholder="GDC-ACTIF"/>
        <button className="primary wide" onClick={scan}>Valider</button>
        {scanResult === 'ok' && <div className="scan-result authorized"><ShieldCheck/><strong>AUTORISÉ — MONTEZ</strong></div>}
        {scanResult === 'no' && <div className="scan-result refused"><XCircle/><strong>REFUSÉ — ABONNEMENT EXPIRÉ</strong></div>}
      </section>}
      {mode === 'cash' && <section className="action-card">
        <button className="back" onClick={() => setMode('')}><ChevronLeft/> Retour</button><h2>Encaisser cash</h2>
        <label>Abonné</label><select value={cashName} onChange={e => setCashName(e.target.value)}><option value="">Choisir</option>{users.map(u => <option key={u.id}>{u.name}</option>)}</select>
        <label>Montant</label><input value="15 000 FCFA" readOnly/>
        <label>PIN manager</label><input className="pin" type="password" inputMode="numeric" maxLength={4} value={cashPin} onChange={e => setCashPin(e.target.value.replace(/\D/g,''))}/>
        <button className="primary wide" disabled={!cashName || cashPin.length !== 4} onClick={cash}>Valider l’encaissement</button>
      </section>}
      <section className="passengers"><h2>Passagers du jour</h2>{users.map(u => <div className="passenger-row" key={u.id}><span className={u.mounted ? 'avatar mounted':'avatar'}>{u.name[0]}</span><div><strong>{u.name}</strong><small>{u.status}</small></div><b className={u.mounted?'green':'gray'}>{u.mounted?'Monté':'Non monté'}</b></div>)}</section>
    </main>
  )
}

function Driver() {
  return <main className="page"><h1>Ma tournée</h1><section className="driver-card"><CarFront/><div><small>Mon car</small><strong>CI-4525 • 52 places</strong></div></section><section className="card"><h3>Yopougon — Plateau</h3><Info icon={<Clock3/>} label="Départ" value="06:30"/><Info icon={<Clock3/>} label="Retour" value="18:15"/><Info icon={<MapPin/>} label="Arrêts" value="6 points"/></section><section className="card"><h3>Horaires</h3>{['06:30 Yopougon-Selmer','07:15 Campus','08:00 Plateau'].map(x => <div className="schedule" key={x}>{x}</div>)}</section></main>
}

function Admin() {
  const [tab, setTab] = useState('overview')
  const [team, setTeam] = useStored('gdc-team-accounts', [
    { id: 1, name: 'Mme Touré', phone: '0700000010', pin: '0000', role: 'admin', active: true },
  ])
  const [newMember, setNewMember] = useState({ name:'', phone:'', pin:'', role:'manager' })
  const addMember = () => {
    if (!newMember.name || newMember.pin.length !== 4) return
    setTeam(items => [...items, { ...newMember, id: Date.now(), active:true }])
    setNewMember({ name:'', phone:'', pin:'', role:'manager' })
  }
  const exportCsv = () => {
    const csv = 'Nom,Ligne,Statut,Fin,Mode\n' + seedUsers.map(u => `${u.name},${u.line},${u.status},${u.end},${u.mode}`).join('\n')
    const url = URL.createObjectURL(new Blob([csv], {type:'text/csv'}))
    const link = document.createElement('a'); link.href=url; link.download='paiements.csv'; link.click(); URL.revokeObjectURL(url)
  }
  return (
    <main className="page admin">
      <nav className="tabs"><button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}>Vue</button><button className={tab==='cars'?'active':''} onClick={()=>setTab('cars')}>Cars</button><button className={tab==='users'?'active':''} onClick={()=>setTab('users')}>Abonnés</button><button className={tab==='team'?'active':''} onClick={()=>setTab('team')}>Équipe</button></nav>
      {tab === 'overview' && <>
        <h1>Tableau de bord</h1><div className="metrics"><Metric value="12" label="Cars"/><Metric value="18" label="Chauffeurs"/><Metric value="248" label="Actifs"/><Metric value="37" label="En attente"/></div>
        <section className="money-card"><small>ARGENT DU MOIS</small><strong>8 420 000 FCFA</strong><div><span>Mobile Money<b>5 250 000</b></span><span>Cash<b>3 170 000</b></span></div></section>
        <button className="secondary wide" onClick={exportCsv}><Download/> Exporter les paiements CSV</button>
      </>}
      {tab === 'cars' && <><h1>Cars & lignes</h1><button className="primary wide"><Plus/> Ajouter un car</button>{[['CI-4525','Yopougon - Plateau','84'],['CI-2281','Cocody - Adjamé','62'],['CI-9012','Abobo - Plateau','71']].map(c=><section className="fleet-row" key={c[0]}><span><BusFront/></span><div><strong>{c[0]}</strong><small>{c[1]}</small></div><b>{c[2]} abonnés</b></section>)}</>}
      {tab === 'users' && <><h1>Abonnés</h1><button className="secondary wide" onClick={exportCsv}><Download/> Exporter CSV</button>{seedUsers.map(u=><section className="subscriber-row" key={u.id}><span className="avatar">{u.name[0]}</span><div><strong>{u.name}</strong><small>{u.line}</small></div><b className={u.status==='Actif'?'status active':'status pending'}>{u.status}</b></section>)}</>}
      {tab === 'team' && <>
        <h1>Comptes équipe</h1>
        <p className="muted">Seul l’administrateur peut créer, désactiver ou supprimer ces comptes.</p>
        <section className="card team-form">
          <h3>Ajouter un membre</h3>
          <label>Nom</label><input value={newMember.name} onChange={e => setNewMember(v => ({...v,name:e.target.value}))}/>
          <label>Numéro attribué</label><input inputMode="tel" value={newMember.phone} onChange={e => setNewMember(v => ({...v,phone:e.target.value}))}/>
          <label>PIN à 4 chiffres</label><input className="pin" type="password" inputMode="numeric" maxLength={4} value={newMember.pin} onChange={e => setNewMember(v => ({...v,pin:e.target.value.replace(/\D/g,'')}))}/>
          <label>Rôle</label><select value={newMember.role} onChange={e => setNewMember(v => ({...v,role:e.target.value}))}><option value="manager">Manager</option><option value="chauffeur">Chauffeur</option><option value="admin">Admin</option></select>
          <button className="primary wide" disabled={!newMember.name || newMember.pin.length !== 4} onClick={addMember}><Plus/> Ajouter le compte</button>
        </section>
        {team.map(member => <section className="team-row" key={member.id}>
          <span className="avatar">{member.name[0]}</span>
          <div><strong>{member.name}</strong><small>{member.role} • {member.phone}</small></div>
          <button className={member.active === false ? 'enable-button':'disable-button'} onClick={() => setTeam(items => items.map(a => a.id === member.id ? {...a,active:a.active === false} : a))}>{member.active === false ? 'Activer' : 'Désactiver'}</button>
        </section>)}
      </>}
    </main>
  )
}

function Metric({value,label}) { return <section className="metric"><strong>{value}</strong><small>{label}</small></section> }

createRoot(document.getElementById('root')).render(<App/>)
