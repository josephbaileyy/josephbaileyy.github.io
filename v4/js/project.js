// The script on every project page. It only adds motion to the page's figure: each mount
// looks for its own project and does nothing on the other pages.
import { mountAmcvnFold } from './components/amcvn-fold.js';

mountAmcvnFold(document.getElementById('am-cvn-photometry'));
