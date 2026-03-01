import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentSession } from '../lib/services';
import { LoadingScreen } from '../components/LoadingScreen';

export function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      const { error } = await getCurrentSession();
      
      if (error) {
        console.error('Auth callback error:', error);
        navigate('/login?error=' + encodeURIComponent(error.message));
      } else {
        navigate('/');
      }
    };

    handleCallback();
  }, [navigate]);

  return <LoadingScreen />;
}
