
import { Link } from "react-router-dom";


function Landing(){
    return(
      <div className="min-h-screen">
        <header className="bg-[#242424] px-4 py-3 text-white/80">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 pr-12">
          <h1 className="shrink-0 font-bold">Paytrack</h1>
          <div className="hidden sm:block">
            <ul className="flex gap-4 text-sm">
              <li className="hover:text-white">About</li>
              <li className="hover:text-white">Features</li>
              <li className="hover:text-white">Pricing</li>
            </ul>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link to="/login" className="text-sm hover:text-white">Login</Link>
            <Link to="/register" className="rounded border border-white/20 bg-black/20 px-4 py-2 text-sm hover:bg-white/10">Register</Link>
          </div>
        </nav>
        </header>
      </div>
    )
}
export default Landing;