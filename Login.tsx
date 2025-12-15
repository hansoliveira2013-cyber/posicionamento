import React, { useState } from 'react';

interface LoginProps {
  onLogin: (status: boolean) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Reset Password States
  const [isResetOpen, setIsResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<'idle' | 'sending' | 'success'>('idle');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Simulate API delay
    setTimeout(() => {
      // Hardcoded credentials for client-side demo
      if (username === 'admin' && password === '1234') {
        onLogin(true);
      } else {
        setError('Usuário ou senha incorretos.');
        setIsLoading(false);
      }
    }, 800);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus('sending');
    
    // Simulate API call for password reset
    setTimeout(() => {
      setResetStatus('success');
    }, 1500);
  };

  const closeResetModal = () => {
    setIsResetOpen(false);
    setResetStatus('idle');
    setResetEmail('');
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans overflow-hidden">
      
      {/* Background Video & Overlay */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
          poster="https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?q=80&w=2070&auto=format&fit=crop"
        >
          {/* Truck/Logistics Video Source */}
          <source 
            src="https://videos.pexels.com/video-files/2883060/2883060-hd_1920_1080_24fps.mp4" 
            type="video/mp4" 
          />
          {/* Fallback image if video fails or on data-saver mode */}
          <img 
            src="https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?q=80&w=2070&auto=format&fit=crop" 
            alt="Caminhão na estrada" 
            className="w-full h-full object-cover"
          />
        </video>
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-gray-900 bg-opacity-70 backdrop-blur-[2px]"></div>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Logo Container */}
        <div className="flex justify-center mb-6">
           {/* White container added for logo visibility against dark background */}
           <div className="bg-white p-4 rounded-xl shadow-2xl flex items-center justify-center">
             <img 
               src="logo.png" 
               alt="FN Transportes" 
               className="h-20 w-auto object-contain"
               onError={(e) => {
                 // Fallback if image not found
                 e.currentTarget.style.display = 'none';
                 e.currentTarget.parentElement?.classList.remove('bg-white', 'p-4'); // Remove white box if fallback is shown
                 e.currentTarget.parentElement?.nextElementSibling?.classList.remove('hidden');
               }}
             />
           </div>

           {/* Fallback Text Logo (Updated to Black/Red theme) */}
           <div className="hidden flex flex-col items-center">
              <div className="w-16 h-16 bg-black rounded-xl flex items-center justify-center text-white font-bold text-3xl shadow-lg mb-2 border-2 border-brand-600">
                <span className="text-brand-600">F</span>N
              </div>
              <h1 className="text-2xl font-bold text-white tracking-tight drop-shadow-md">
                FN Transportes
              </h1>
           </div>
        </div>
        
        <h2 className="mt-2 text-center text-3xl font-extrabold text-white drop-shadow-md">
          Painel Logístico
        </h2>
        <p className="mt-2 text-center text-sm text-gray-200">
          Acesse para gerenciar suas entregas
        </p>
      </div>

      <div className="relative z-10 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white/95 backdrop-blur py-8 px-4 shadow-2xl sm:rounded-lg sm:px-10 border border-white/50">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-700 font-medium">{error}</p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                Usuário
              </label>
              <div className="mt-1">
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brand-500 focus:border-brand-500 sm:text-sm transition duration-150 ease-in-out"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Senha
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brand-500 focus:border-brand-500 sm:text-sm transition duration-150 ease-in-out"
                />
              </div>
              <div className="flex justify-end mt-2">
                <button 
                  type="button"
                  onClick={() => setIsResetOpen(true)}
                  className="text-sm font-medium text-brand-600 hover:text-brand-500 focus:outline-none underline"
                >
                  Esqueceu a senha?
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition duration-150 ease-in-out ${isLoading ? 'opacity-70 cursor-not-allowed' : ''}`}
              >
                {isLoading ? (
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : null}
                {isLoading ? 'Entrando...' : 'Entrar'}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500 rounded text-xs uppercase tracking-wider">
                  Sistema Interno
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <p className="mt-4 text-center text-xs text-gray-300 drop-shadow">
           &copy; {new Date().getFullYear()} FN Transportes. Todos os direitos reservados.
        </p>
      </div>

      {/* Modal de Recuperação de Senha */}
      {isResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 relative">
            
            {resetStatus === 'success' ? (
              <div className="text-center py-4">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900">Solicitação Enviada!</h3>
                <p className="mt-2 text-sm text-gray-500">
                  Se o e-mail <strong>{resetEmail}</strong> estiver cadastrado, você receberá um link para redefinir sua senha em instantes.
                </p>
                <button
                  onClick={closeResetModal}
                  className="mt-6 w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-brand-600 text-base font-medium text-white hover:bg-brand-700 focus:outline-none sm:text-sm"
                >
                  Voltar ao Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit}>
                <div className="mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Recuperar Senha</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Digite seu e-mail corporativo para receber as instruções de redefinição.
                  </p>
                </div>
                
                <div className="mb-5">
                  <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700 mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    id="reset-email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="seu.email@fn.log.br"
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-brand-500 focus:border-brand-500 sm:text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeResetModal}
                    className="inline-flex justify-center rounded-md border border-gray-300 px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:text-sm"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={resetStatus === 'sending'}
                    className="inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-brand-600 text-base font-medium text-white hover:bg-brand-700 focus:outline-none sm:text-sm disabled:opacity-70"
                  >
                    {resetStatus === 'sending' ? 'Enviando...' : 'Enviar Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;