import Terminal from "../components/Terminal";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-950 p-4">
      <h1 className="text-3xl font-bold text-white mb-8">Web Terminal</h1>
      <div className="flex items-center justify-center w-full">
        <div className="flex flex-row items-stretch justify-center w-full max-w-6xl gap-8">
          <Terminal />
        </div>
      </div>
    </div>
  );
}
