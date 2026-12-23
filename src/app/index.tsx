import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { openAccount } from '../account';
import { CookingForm } from '../components/cooking-form';
import { bodyFont, ink } from '../components/receipt';

export default function Home() {
  const [accountKey, setAccountKey] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    void openAccount()
      .then(setAccountKey)
      .catch(() => setFailed(true));
  }, []);
  if (accountKey) return <CookingForm accountKey={accountKey} />;
  return (
    <Text style={{ fontFamily: bodyFont, color: ink, fontSize: 22, padding: 24 }}>
      {failed ? 'Could not open this cookbook. Restart Sambal.' : 'Opening cookbook…'}
    </Text>
  );
}
