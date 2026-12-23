import { useEffect, useState } from 'react';
import axios from 'axios';

export default function Fib() {
  const [seenIndexes, setSeenIndexes] = useState([]);
  const [values, setValues] = useState({});
  const [index, setIndex] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchData() {
      setLoading(true);
      setLoadError('');

      try {
        const [current, all] = await Promise.all([
          axios.get('/api/values/current', { signal: controller.signal }),
          axios.get('/api/values/all', { signal: controller.signal }),
        ]);

        if (!controller.signal.aborted) {
          setValues(current.data);
          setSeenIndexes(all.data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadError('Could not load values. Check that the API is running.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchData();
    return () => controller.abort();
  }, [refreshKey]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');

    const number = Number(index);
    if (index.trim() === '' || !Number.isInteger(number) || number < 0 || number > 40) {
      setSubmitError('Enter a whole number from 0 to 40.');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('/api/values', { index: number });
      setIndex('');
      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      const message = error.response?.data;
      setSubmitError(typeof message === 'string' && message
        ? message
        : 'Could not submit the index. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <label htmlFor="fib-index">Enter your index:</label>
        <input
          id="fib-index"
          type="number"
          min="0"
          max="40"
          step="1"
          required
          value={index}
          onChange={(event) => setIndex(event.target.value)}
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit'}
        </button>
      </form>

      {submitError && <p role="alert">{submitError}</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {loading && <p role="status">Loading values...</p>}

      <h3>Indexes I have seen:</h3>
      {seenIndexes.map(({ number }) => number).join(', ')}

      <h3>Calculated Values:</h3>
      {Object.entries(values).map(([key, value]) => (
        <div key={key}>
          For index {key} I calculated {value}
        </div>
      ))}
    </div>
  );
}
