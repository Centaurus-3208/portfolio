import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import Products from './components/Products.jsx'
import Footer from './components/Footer.jsx'
import './index.css'

function App() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Products />
      </main>
      <Footer />
    </>
  )
}

export default App
