// Фото взяты из экспорта макета Figma (файлы в src/assets/design)
import lake from '../assets/design/detail-lake.jpg';
import canyon from '../assets/design/detail-canyon.jpg';
import felt from '../assets/design/detail-felt.jpg';
import tourLake from '../assets/design/tour-issyk.jpg';
import tourYurt from '../assets/design/tour-songkul.jpg';
import tourHike from '../assets/design/tour-hike.jpg';
import destIssykKul from '../assets/design/dest-issykkul.jpg';
import destSongKul from '../assets/design/dest-songkul.jpg';
import destKarakol from '../assets/design/dest-karakol.jpg';
import horses from '../assets/design/planner-horses.jpg';

export const images = {
  lake,
  canyon,
  felt,
  destIssykKul,
  destSongKul,
  destKarakol,
  horses,
};

// В базе нет фото туров, поэтому подбираем картинку по направлению
export function cardImage(tour) {
  const text = `${tour.destination_name || ''} ${tour.title || ''}`;
  if (/Enilchek|Эңилчек|Энильчек|Сон-Куль|Song/i.test(text)) return tourYurt;
  if (/Karakol|Ala-Too|Kashka|Chunkurchak|Чуңкурчак|Каракол|Горнолыж|Ала-Тоо|Ала-Арча|Кашка|Чункурчак/i.test(text)) return tourHike;
  return tourLake;
}
