import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';

const PlaylistDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter state — NEW
  const [query, setQuery] = useState('');
  const [filtering, setFiltering] = useState(false);
  const [filterError, setFilterError] = useState(null);
  const [filterResult, setFilterResult] = useState(null); // null = not filtered yet

  // Save playlist state
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(null);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetchTracks = async () => {
      try {
        const response = await api.get(`/playlists/${id}`);
        console.log("Raw API response:", response.data);
        
        // Handle both raw array and { items: [] } depending on backend mapping
        const items = Array.isArray(response.data) ? response.data : (response.data.items || []);
        console.log("Track items count:", items.length);
        if (items.length > 0) {
          console.log("First item:", JSON.stringify(items[0]).substring(0, 200));
        }
        
        setTracks(items);
      } catch (err) {
        console.error('Error fetching tracks:', err);
        setError(err.response?.data?.error || err.message || 'Failed to fetch tracks');
      } finally {
        setLoading(false);
      }
    };
    fetchTracks();
  }, [id, isAuthenticated]);

  // Suggested playlist name effect
  useEffect(() => {
    if (filterResult) {
      setSaveName(filterResult.label ? `${filterResult.label} vibe` : 'Filtered Playlist');
    }
  }, [filterResult]);

  // Filter handler — NEW
  const handleFilter = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setFiltering(true);
    setFilterError(null);
    setFilterResult(null);

    try {
      const response = await api.post('/playlists/filter', {
        playlistId: id,
        query: query.trim(),
        topN: 50,
      });
      setFilterResult(response.data);
    } catch (err) {
      console.error('Filter error:', err);
      setFilterError(err.response?.data?.error || err.message || 'Filter failed');
    } finally {
      setFiltering(false);
    }
  };

  // Clear filter — NEW
  const handleClearFilter = () => {
    setFilterResult(null);
    setFilterError(null);
    setQuery('');
    setSaveSuccess(null);
    setSaveError(null);
  };

  // Save handler
  const handleSavePlaylist = async (e) => {
    e.preventDefault();
    const tracksToSave = filterResult?.tracks || [];
    if (!saveName.trim() || tracksToSave.length === 0) return;

    setSaving(true);
    setSaveError(null);

    const uris = tracksToSave.map(item => {
      const track = item.track || item;
      return track.uri || `spotify:track:${track.id}`;
    }).filter(Boolean);

    // Read userId stored during login - avoids a /me API call in the backend
    const userId = localStorage.getItem('spotify_user_id');

    try {
      const response = await api.post('/playlists/save', {
        name: saveName.trim(),
        uris: uris,
        userId: userId  // Pass directly so backend doesn't need to call /me
      });
      setSaveSuccess({
        id: response.data.playlistId,
        name: saveName.trim()
      });
    } catch (err) {
      console.error('Save playlist error:', err);
      setSaveError(err.response?.data?.error || err.message || 'Failed to save playlist');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-white bg-black min-h-screen flex justify-center items-center">Loading tracks...</div>;
  if (error) return <div className="p-8 text-red-400 bg-black min-h-screen flex justify-center items-center">{error}</div>;

  // Decide what to show — NEW
  const isFiltered = filterResult !== null;
  const displayTracks = isFiltered ? filterResult.tracks : tracks;

  return (
    <div className="p-8 min-h-screen bg-black text-white">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate(-1)} className="mb-6 text-gray-400 hover:text-white transition flex items-center gap-2">
          &larr; Back to Dashboard
        </button>
        <h1 className="text-3xl font-bold mb-2">Playlist Tracks</h1>

        {/* Filter Bar — NEW */}
        <form onSubmit={handleFilter} className="my-4 flex gap-3">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder='e.g. "songs for sleeping", "workout", "chill vibes"'
            className="flex-1 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition"
            disabled={filtering}
          />
          <button
            type="submit"
            disabled={filtering || !query.trim()}
            className="px-6 py-3 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition"
          >
            {filtering ? 'Filtering...' : 'Filter'}
          </button>
          {isFiltered && (
            <button
              type="button"
              onClick={handleClearFilter}
              className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
            >
              Clear
            </button>
          )}
        </form>

        {/* Filter Result Banner — NEW */}
        {isFiltered && (
          <div className="mb-3 p-4 bg-gray-900 border border-green-800 rounded-lg flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-green-400 font-semibold">{filterResult.label}</span>
              <span className="text-gray-400 ml-2 text-sm">
                — {filterResult.tracks.length} of {filterResult.totalConsidered} tracks matched
                {filterResult.relaxed && <span className="text-yellow-400 ml-2">(filters relaxed)</span>}
              </span>
            </div>
            <span className="text-xs text-gray-500">
              via {filterResult.intentSource === 'rules' ? '⚡ rules' : '🤖 AI'}
            </span>
          </div>
        )}

        {/* Filter Error — NEW */}
        {filterError && (
          <div className="mb-3 p-3 bg-red-900 border border-red-700 rounded-lg text-red-300 text-sm">
            {filterError}
          </div>
        )}

        {/* Save Playlist Section */}
        {isFiltered && !saveSuccess && (
          <div className="mb-6 p-6 bg-gray-900/60 backdrop-blur border border-green-800/30 rounded-2xl shadow-xl transition-all duration-300">
            <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-green-400">
              <span>💾</span> Save these {displayTracks.length} tracks as a new playlist
            </h3>
            <form onSubmit={handleSavePlaylist} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={saveName}
                onChange={e => setSaveName(e.target.value)}
                placeholder="New playlist name..."
                className="flex-1 px-4 py-3 bg-black/40 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
                disabled={saving}
                required
              />
              <button
                type="submit"
                disabled={saving || !saveName.trim() || displayTracks.length === 0}
                className="px-6 py-3 bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 shrink-0"
              >
                {saving ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Saving...
                  </>
                ) : 'Save to Spotify'}
              </button>
            </form>
            {saveError && (
              <p className="text-sm text-red-400 mt-2 font-medium">⚠️ {saveError}</p>
            )}
          </div>
        )}

        {/* Save Success Banner */}
        {saveSuccess && (
          <div className="mb-6 p-6 bg-green-950/40 backdrop-blur border border-green-500/30 rounded-2xl shadow-xl text-center flex flex-col items-center justify-center gap-4 transition-all duration-300 animate-fade-in">
            <div className="w-12 h-12 bg-green-900/50 border border-green-500/30 rounded-full flex items-center justify-center text-2xl text-green-400">
              🎉
            </div>
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Playlist Saved Successfully!</h3>
              <p className="text-sm text-gray-300">
                Created "<span className="text-green-400 font-semibold">{saveSuccess.name}</span>" with {displayTracks.length} tracks.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => navigate(`/playlist/${saveSuccess.id}`, { replace: true })}
                className="px-5 py-2.5 bg-green-600 hover:bg-green-500 text-white font-semibold rounded-lg text-sm transition"
              >
                View New Playlist
              </button>
              <button
                onClick={() => {
                  setSaveSuccess(null);
                  handleClearFilter();
                }}
                className="px-5 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm transition"
              >
                Done
              </button>
            </div>
          </div>
        )}

        <p className="text-gray-400 mb-6">{displayTracks.length} tracks</p>

        <div className="bg-gray-900 rounded-lg p-6 shadow-xl">
          {displayTracks.length === 0 ? (
            <p className="text-gray-400 text-center py-8">
              {isFiltered ? 'No tracks matched your query. Try something different.' : 'No tracks found.'}
            </p>
          ) : (
            <ul className="space-y-2">
              {displayTracks.map((item, index) => {
                // Handle both formats:
                // Standard: { track: { id, name, artists, album, ... } }
                // Dev Mode: { id, name, artists, album, ... } (track IS the item)
                // Filtered: { id, name, artists, score, ... } (flat from filter endpoint)
                const track = item.track || item;
                if (!track || !track.name) return null;
                const durationMs = track.duration_ms || track.durationMs;
                const albumUrl = track.album?.images?.[0]?.url || track.album?.imageUrl;
                return (
                  <li key={track.id || index} className="flex items-start space-x-4 p-3 hover:bg-gray-800 rounded-md transition cursor-default">
                    {albumUrl ? (
                      <img src={albumUrl} className="w-12 h-12 rounded object-cover shadow-sm shrink-0" alt={track.name} />
                    ) : (
                      <div className="w-12 h-12 bg-gray-700 rounded flex items-center justify-center shrink-0">🎵</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">{track.name}</p>
                      <p className="text-sm text-gray-400 truncate">
                        {track.artists?.map(a => a.name || a).join(', ') || 'Unknown Artist'}
                      </p>
                      {isFiltered && item.matchReasons && item.matchReasons.length > 0 && (
                        <p className="text-xs text-green-400/90 mt-1 italic line-clamp-2">
                          💡 {Array.isArray(item.matchReasons) ? item.matchReasons.join('. ') : item.matchReasons}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 self-center">
                      {/* Score badge only shown when filtered — NEW */}
                      {isFiltered && item.score !== undefined && (
                        <span className="text-xs px-2 py-1 rounded-full bg-green-950 text-green-300 font-semibold border border-green-800/30">
                          {item.score}% match
                        </span>
                      )}
                      {durationMs && (
                        <span className="text-sm text-gray-500">
                          {Math.floor(durationMs / 60000)}:{String(Math.floor((durationMs % 60000) / 1000)).padStart(2, '0')}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlaylistDetail;
