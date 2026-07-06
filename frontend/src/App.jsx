import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Navbar    from './components/Navbar'
import Landing   from './pages/Landing'
import Predict   from './pages/Predict'
import Analytics from './pages/Analytics'
import About     from './pages/About'
import Contact   from './pages/Contact'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <Navbar/>
      <Routes>
        <Route path="/"          element={<Landing/>}/>
        <Route path="/predict"   element={<Predict/>}/>
        <Route path="/analytics" element={<Analytics/>}/>
        <Route path="/about"     element={<About/>}/>
        <Route path="/contact"   element={<Contact/>}/>
      </Routes>
    </BrowserRouter>
  )
}
