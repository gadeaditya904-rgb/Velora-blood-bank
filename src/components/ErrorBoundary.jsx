import { Component } from 'react';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught:', error, info);
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="state-page" role="alert">
          <div className="state-card">
            <div className="state-icon danger">
              <AlertTriangle size={28} aria-hidden="true" />
            </div>
            <h1 className="state-title">Something went wrong</h1>
            <p className="state-desc">
              Velora encountered an unexpected application error. Your stored data has not been
              modified.
            </p>
            {this.state.errorMessage && (
              <p className="state-code mono">{this.state.errorMessage}</p>
            )}
            <div className="state-actions">
              <button type="button" className="btn btn-primary" onClick={this.handleReload}>
                <RotateCw size={16} aria-hidden="true" />
                Reload Application
              </button>
              <button type="button" className="btn btn-secondary" onClick={this.handleGoHome}>
                <Home size={16} aria-hidden="true" />
                Return to Home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
