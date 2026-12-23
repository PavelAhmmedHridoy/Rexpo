import { Link } from "react-router-dom";

export default function App() {
  return (
    <div className="flex-1 flex items-center justify-center min-h-screen bg-[#050505] text-white">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Hello World</h1>
        <Link
          to="/docs"
          className="inline-block px-6 py-3 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
        >
          Read the docs →
        </Link>
      </div>
    </div>
  );
}
