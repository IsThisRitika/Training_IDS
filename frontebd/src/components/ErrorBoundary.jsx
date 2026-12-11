
import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Application Error:", error);
    console.error("Error Details:", errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#171326] p-6 text-[#f5e6c8]">

          <div className="w-full max-w-lg rounded-2xl border border-red-500/40 bg-purple-950 p-8 text-center shadow-xl">

            <div className="mb-5 text-6xl">
              ⚠️
            </div>

            <h1 className="mb-3 text-3xl font-bold text-red-400">
              Something went wrong!
            </h1>

            <p className="mb-6 text-purple-200">
              An unexpected error occurred in the application.
              Please reload the page and try again.
            </p>

            {import.meta.env.DEV && (
              <p className="mb-6 break-words rounded-lg bg-black/30 p-3 text-left text-sm text-red-300">
                {this.state.error?.message}
              </p>
            )}

            <button
              onClick={this.handleReload}
              className="rounded-lg bg-yellow-400 px-6 py-3 font-bold text-purple-950 transition hover:bg-yellow-300"
            >
              Reload Application
            </button>

          </div>

        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
