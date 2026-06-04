import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase/config';

const Debug = () => {
  const [output, setOutput] = useState('Running debug...');

  useEffect(() => {
    async function runDebug() {
      try {
        let results = {};
        
        // Test Timetable Fetch
        const { data: tData, error: tError } = await supabase.from('timetable').select('*').limit(1);
        results.timetable = { error: tError };
        
        // Test Announcements Insert
        const { error: aError } = await supabase.from('announcements').insert([{
          title: 'Debug Test',
          body: 'Test',
          category: 'General',
          target_role: 'all'
        }]);
        results.announcementsInsert = { error: aError };

        // Test Events Insert
        const { error: eError } = await supabase.from('events').insert([{
          title: 'Debug Event',
          date: '2026-05-01',
          type: 'event'
        }]);
        results.eventsInsert = { error: eError };

        setOutput(JSON.stringify(results, null, 2));
      } catch (err) {
        setOutput(err.toString());
      }
    }
    runDebug();
  }, []);

  return (
    <pre id="debug-output" style={{ padding: '20px', whiteSpace: 'pre-wrap' }}>
      {output}
    </pre>
  );
};

export default Debug;
