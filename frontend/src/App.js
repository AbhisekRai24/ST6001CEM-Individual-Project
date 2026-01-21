import DashboardPage from "./pages/DashboardPage.js";

function App() {
  return (
    <div className="app-shell">
      <DashboardPage />
      <style>{`
        body {
          margin: 0;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}

export default App;