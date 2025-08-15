import Navbar from "../components/Navbar";

const Home = () => {
  return (
    <div className="flex flex-col items-center">
      <Navbar />
      <div className="flex w-screen items-center">Welcome to home page</div>
    </div>
  );
};

export default Home;
