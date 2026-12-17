import { useState, type FormEvent } from 'react';
import { useRouter } from '@/lib/client/nav';
import { LOGIN_MESSAGES, login } from '@/fx/auth/session';
import { newCaptcha } from './captcha-code';

/** The sign-in form's state and submit, shared by the Tile and Normal login views. */
export function useLoginForm(initialCaptcha: string) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [captcha, setCaptcha] = useState(initialCaptcha);
  const [captchaInput, setCaptchaInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const refreshCaptcha = () => { setCaptcha(newCaptcha()); setCaptchaInput(''); };

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!username || !password) { setError(LOGIN_MESSAGES.missing); return; }
    if (captchaInput.trim().toUpperCase() !== captcha) { setError('That captcha code does not match. Please try the new code.'); refreshCaptcha(); return; }
    setPassword('');
    // The workspace login is checked in this browser through the FX sign-in provider (it gates the screens; SAP checks its own users).
    const result = login(username, password);
    if (!result.ok) { setError(LOGIN_MESSAGES[result.reason]); refreshCaptcha(); return; }
    setBusy(true);
    setError('');
    router.replace('/');
    router.refresh();
  }

  return { username, setUsername, password, setPassword, show, setShow, captcha, captchaInput, setCaptchaInput, busy, error, refreshCaptcha, submit };
}
