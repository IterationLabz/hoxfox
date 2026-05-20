const express = require('express');
const playlistController = require('../controllers/playlistController');

const router = express.Router();

router.get('/',            playlistController.getPlaylists);
router.get('/:id',         playlistController.getPlaylistTracks);
router.post('/filter',     playlistController.filterPlaylist);
router.post('/create',     playlistController.createPlaylist);
router.post('/add-tracks', playlistController.addTracksToPlaylist);
router.post('/save',       playlistController.saveFilteredPlaylist);

module.exports = router;