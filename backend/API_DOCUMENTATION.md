# Trip4U Backend API

Документация составлена по текущим `main.py`, `schemas.py`, `models.py` и `database.py`. Контракты ниже описывают фактическую реализацию; ограничения и неподтверждённые данные отмечены отдельно.

## 1. Общая информация

- **Название:** Trip4U API, версия `1.0.0`.
- **Backend-фреймворк:** FastAPI.
- **Формат:** JSON для тел запросов и ответов; даты передаются строкой ISO 8601 (`YYYY-MM-DD`). Для query-параметров значения передаются в URL.
- **Локальный адрес:** `http://127.0.0.1:8000`.
- **Swagger UI:** `http://127.0.0.1:8000/docs`.
- **CORS.** Всегда разрешён `http://localhost:5173`. Переменная окружения Backend `CORS_ORIGINS` добавляет адреса Frontend через запятую. Разрешены все методы и заголовки, `allow_credentials=False`.
- **База:** SQLite-файл `trip4u.db` рядом с `database.py`. SQLAlchemy включает `PRAGMA foreign_keys=ON` для каждого нового соединения.

### Язык каталога и чата

Параметр запроса `lang` принимает `ru` (по умолчанию), `en`, `ky`. Другие коды дают HTTP 422. Передавайте язык и для POST, например `POST /api/trips/recommend?lang=ky`. Для `POST /api/chat` допустимо тело `{"message":"Recommend a mountain tour for two days","lang":"en"}`. При конфликте приоритет у параметра URL.

Локализуются карточки, направления, города отправления, подборки компаний, причины подбора, сообщения планировщика и ответы чата. Если перевод отсутствует, возвращается исходное значение поля, включая `null`. Сохраняются названия компаний, цены и коды статусов. Технические сообщения валидации FastAPI могут быть на английском.

Поле `interests` в карточке остаётся строкой через запятую, в вариантах `/api/plan-trip` остаётся массивом. Массив `interest_ids` содержит стабильные ключи. Для неизвестных категорий сохраняется исходный тег. В GET-поиске используйте повторяемый параметр `interest`, в JSON поиска, рекомендаций и планировщика — массив `interests`. Принимаются ключи, названия на любом из трёх языков и прежние русские варианты.

| Ключ | RU | EN | KY |
|---|---|---|---|
| mountains | Горы | Mountains | Тоолор |
| lakes | Озёра | Lakes | Көлдөр |
| canyons | Каньоны | Canyons | Каньондор |
| hiking | Походы | Hiking | Жөө жүрүштөр |
| panoramas | Панорамы | Panoramas | Панорамалар |

Пример части ответа `GET /api/tours/1?lang=ky`

```json
{
  "id": 1,
  "title": "Ара-Көл шоу-саякаты",
  "description": "Трансфер, жатакана, гид, каттама",
  "destination_name": "Ысык-Көл",
  "interests": "Көлдөр, Тоолор",
  "interest_ids": ["lakes", "mountains"]
}
```

### Обновление SQLite перед запуском

Локально при старой схеме импорт `main` останавливается с инструкцией. На Render при `RENDER=true` обновление выполняется автоматически перед заполнением каталога. Для ручной проверки из каталога `backend` используйте отдельную копию базы. Только вторая команда применяет изменения, создавая новую резервную копию. Без `--db` используется `trip4u.db` рядом с кодом.

```sh
python migrate_languages.py --db /path/to/copy.db
python migrate_languages.py --db /path/to/copy.db --backup /private/before-languages.db
python migrate_languages.py --db /path/to/copy.db
```

Повторная проверка должна показать `columns=0, rows=0`. Добавляются 18 допускающих NULL полей TEXT с суффиксами ru/en/ky для title, description, departure_location у туров и name, description, region у направлений. Скрипт сверяет исходные данные с каталогом, заполняет только NULL в переводах известных записей и проверяет внешние ключи. Все изменения выполняются в одной транзакции. Копия содержит персональные данные. При откате кода старые столбцы остаются доступны. Не восстанавливайте старую копию поверх новых заявок.

Для заведомо новой пустой базы запустите `python seed_data.py` перед стартом сервера. Миграция старых интересов независима и для мультиязычности не обязательна.

### Настройка Render

1. Для Static Site задайте Root Directory `frontend`, Build Command `npm install && npm run build`, Publish Directory `dist` и правило Rewrite `/*` → `/index.html` для маршрутов React Router.
2. До сборки задайте на Static Site `VITE_API_URL=https://trip4u-backend.onrender.com` без суффикса `/api`. После изменения адреса пересоберите сайт. Без переменной клиент обращается к `http://127.0.0.1:8000`.
3. В Environment сервиса Backend добавьте фактический адрес Static Site и при необходимости собственный домен. Например, `CORS_ORIGINS=https://my-site.onrender.com,https://travel.example.com`. Указывайте схему, домен и нестандартный порт без пути. Перезапустите Backend после изменения.

Backend читает окружение процесса при запуске. Файл `.env` автоматически не загружается. Пробелы вокруг адресов и завершающие слеши удаляются, пустые элементы, дубликаты и `*` игнорируются. Без дополнительных адресов доступ из браузера по CORS разрешён только для `http://localhost:5173`.

#### Порядок обновления сервисов

1. До push проверьте автодеплой обоих сервисов. Файл `backend/trip4u.db` исключён из индекса. Проверьте историю на персональные данные. Не передавайте в Git резервные копии.
2. Проверьте Mount Path диска Backend. По умолчанию Render теряет изменения файлов при рестарте и деплое. База лежит рядом с `database.py`. Диск в другом каталоге сам по себе её не сохраняет. До рестарта остановите запись и сохраните независимую актуальную копию вне сервиса. Если экспорт и восстановление невозможны, приостановите обновление. См. [Render Disks](https://render.com/docs/disks).
3. Для Web Service задайте Root Directory `backend`, Build Command `pip install -r requirements.txt` и следующую Start Command. Render автоматически выставляет `RENDER=true`. При наличии старой базы до запросов ORM выполняется миграция переводов с резервной копией в `BACKUP_DIR` (по умолчанию `backend/.backups`). Новая база создаётся сразу с переводами. Затем вызывается заполнение недостающих записей из `seed_data.py`. Отдельный запуск скриптов в Build или Pre-deploy не требуется. Автоматическое заполнение восстанавливает каталог, но не заявки. Для сохранения заявок до старта обеспечьте доступность актуального файла по пути базы. На временной файловой системе резервная копия также временная.

```sh
uvicorn main:app --host 0.0.0.0 --port "$PORT"
```

4. Сохраните текущие `CORS_ORIGINS` с `https://trip4u-frontend.onrender.com`, `GEMINI_API_KEY` и `GEMINI_MODEL`. Проверьте `/api/tours/1?lang=en`, `/api/destinations?lang=ky`, `/api/tours/search?interest=lakes&lang=ru` и количество записей. После миграции при постоянном хранении базы можно вернуть стандартную команду запуска.
5. Затем пересоберите Static Site с настройками выше. Проверьте переключатель, фильтры, сравнение и восстановление языка. Не создавайте тестовые заявки на рабочем сайте.

### Интересы и обновление SQLite

В каталоге используются **Горы, Каньоны, Озёра, Панорамы, Походы**. API принимает также Гора, Каньон, Озеро, Озера, Панорама и Поход. Регистр и пробелы по краям не влияют на поиск. Варианты одной категории учитываются один раз при расчёте рейтинга. Ответы API нормализуются даже для старой базы. Дополнительные пользовательские категории сохраняются.

Из каталога `backend` запустите `python migrate_interests.py` для предварительной проверки. Для применения укажите новый файл резервной копии вне репозитория. Пример для PowerShell с копией в домашнем каталоге.

```powershell
python migrate_interests.py --apply --backup "$HOME/trip4u-before-interests.db"
python migrate_interests.py
```

По умолчанию используется `trip4u.db` рядом со скриптом. Для другой базы добавьте `--db PATH` в каждую команду. При наличии изменений скрипт создаёт и проверяет копию SQLite, затем обновляет только `tours.interests` в одной транзакции. При ошибке записи изменения откатываются. Повторная проверка должна показать 0 изменений. Копия включает заявки и персональные данные. Храните её на постоянном носителе с ограниченным доступом.

### Запуск локально

В PowerShell перейдите в папку с `main.py` (`backend`) и выполните:

```powershell
..\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Для доступа с другого устройства в локальной сети сервер запускают с `--host 0.0.0.0`; вместо `127.0.0.1` клиенту нужен LAN-адрес компьютера с backend. Это не делает API публично размещённым в интернете.

При импорте `main.py` вызывается `Base.metadata.create_all()`: он создаёт отсутствующие таблицы, но не выполняет миграции существующих таблиц.

## 2. Список маршрутов

В `main.py` определено **15 операций на 14 путях**. Для `/api/tours/search` доступны GET и POST. Примеры ошибок с английским текстом соответствуют `lang=en`.

| Метод | Путь | Назначение | Успешный статус |
|---|---|---|---:|
| GET | `/` | Информация о работающем API | 200 |
| GET | `/api/tours` | Список активных туров | 200 |
| GET | `/api/tours/{tour_id}` | Тур по ID | 200 |
| GET | `/api/tours/search` | Поиск активных туров query-фильтрами | 200 |
| POST | `/api/tours/search` | Поиск активных туров JSON-фильтрами | 200 |
| POST | `/api/trips/recommend` | Ранжирование туров по предпочтениям | 200 |
| POST | `/api/plan-trip` | Подбор вариантов Plan My Trip | 200 |
| GET | `/api/destinations` | Все направления | 200 |
| GET | `/api/destinations/{destination_id}` | Одно направление | 200 |
| GET | `/api/destinations/{destination_id}/tours` | Активные туры направления | 200 |
| GET | `/api/companies` | Все компании с активными турами | 200 |
| GET | `/api/companies/{company_id}` | Компания с активными турами | 200 |
| GET | `/api/companies/{company_id}/tours` | Активные туры компании | 200 |
| POST | `/api/applications` | Создать заявку | 201 |
| POST | `/api/chat` | Помощник и подбор туров | 200 |

### `GET /`

Корневой маршрут поддерживает `lang`. Пример ответа по умолчанию

```json
{
  "message": "Добро пожаловать в Trip4U!",
  "status": "Backend is running",
  "database": "Connected"
}
```

Строка `database: Connected` формируется статически и сама по себе не является отдельной проверкой состояния SQLite.

Для GET-маршрутов без отдельно описанной ошибки типичные статусы: `200`, `422` для невалидного типа path/query-параметра, `405` при использовании неподдерживаемого метода. Для JSON-маршрутов `422` возвращается при ошибке валидации тела. FastAPI формирует тело ошибки с полем `detail`.

`GET /api/applications/{application_id}` в текущей реализации отсутствует и здесь не документируется. Получение заявки по ID публично не предоставляется.

## 3. Формат объекта тура

`TourResponse` используется в каталоге, деталях, поиске и связанных списках.

| Поле | Тип | Nullable/optional | Назначение |
|---|---|---|---|
| `id` | integer | Нет | ID тура в SQLite |
| `title` | string | Нет | Название |
| `description` | string | Да | Описание |
| `price_kgs` | integer | Нет | Цена, записанная в каталоге, KGS |
| `duration_days` | integer | Нет | Длительность в днях |
| `departure_location` | string | Да | Место отправления |
| `interests` | string | Да | Теги одной строкой через запятую, например `Озёра, Горы` |
| `company_id` | integer | Да | ID компании |
| `destination_id` | integer | Да | ID направления |
| `company_name` | string | Да | Название связанной компании |
| `destination_name` | string | Да | Название связанного направления |

Пример фактического объекта из текущего каталога (данные могут измениться при обновлении БД):

```json
{
  "id": 1,
  "title": "Ара Көл Шоу - Саякат",
  "description": "Трансфер, проживание, гид, каттама",
  "price_kgs": 1800,
  "duration_days": 2,
  "departure_location": "Бишкек",
  "interests": "Озёра, Горы",
  "company_id": 1,
  "destination_id": 1,
  "company_name": "Boorsok travel",
  "destination_name": "Иссык-Куль"
}
```

## 4. Tours

### `GET /api/tours`

Возвращает массив только активных туров. Поддерживает `lang`. Каждый элемент имеет формат `TourResponse`.

Пример запроса:

```http
GET /api/tours
```

Пример ответа — массив объектов тура из раздела выше, например:

```json
[
  {
    "id": 1,
    "title": "Ара Көл Шоу - Саякат",
    "description": "Трансфер, проживание, гид, каттама",
    "price_kgs": 1800,
    "duration_days": 2,
    "departure_location": "Бишкек",
    "interests": "Озёра, Горы",
    "company_id": 1,
    "destination_id": 1,
    "company_name": "Boorsok travel",
    "destination_name": "Иссык-Куль"
  }
]
```

Если активных туров нет, вернётся `[]`.

### `GET /api/tours/{tour_id}`

Возвращает тур по ID, включая неактивные записи. Это отличается от каталога `GET /api/tours`, который показывает только активные туры.

| Параметр | Тип | Обязательный |
|---|---|---|
| `tour_id` (path) | integer | Да |

Пример запроса: `GET /api/tours/1`.

Пример ответа — объект `TourResponse` из раздела «Формат объекта тура».

- `200` — ответ `TourResponse`.
- `404` — `{"detail":"Tour not found"}`.
- `422` — `tour_id` не является целым числом.

### `GET /api/tours/search`

Все параметры необязательные. Если они не переданы, возвращаются все активные туры. Указанные фильтры применяются совместно через AND; интересы объединяются между собой через OR.

| Query-параметр | Тип | Ограничения и поведение |
|---|---|---|
| `min_price_kgs` | number (float) | Не меньше 0; цена тура должна быть не ниже |
| `max_price_kgs` | number (float) | Не меньше 0; цена тура должна быть не выше |
| `destination_id` | integer | Положительный ID |
| `min_duration_days` | integer | Положительное число; нижняя граница включительно |
| `max_duration_days` | integer | Положительное число; верхняя граница включительно |
| `departure_location` | string | Сопоставление через SQL `ILIKE` с переданным значением после `strip()` |
| `interest` | string, повторяемый | Точное совпадение с отдельным тегом после нормализации интересов; совпасть должен хотя бы один переданный тег |

Повторяющиеся интересы передавайте повторяющимся параметром:

```text
/api/tours/search?interest=Горы&interest=Озёра
```

Пустые значения `interest` отбрасываются; если после этого тегов нет, фильтр по интересам не применяется. В SQLite теги хранятся одной строкой с разделителем-запятой.

Пример сочетания фильтров:

```text
/api/tours/search?min_price_kgs=1500&max_price_kgs=3000&destination_id=4&min_duration_days=1&max_duration_days=2&departure_location=%D0%91%D0%B8%D1%88%D0%BA%D0%B5%D0%BA&interest=%D0%93%D0%BE%D1%80%D1%8B&interest=%D0%9E%D0%B7%D0%B5%D1%80%D0%B0
```

Ответ — массив `TourResponse`, отсортированный сначала по цене, затем по ID.
Его элементы имеют ту же структуру, что и элемент ответа `GET /api/tours`.

- `200` — в том числе пустой массив `[]`.
- `422` — цена или длительность указана отрицательной/нулевой там, где требуется положительное значение; минимальная цена выше максимальной; минимальная длительность выше максимальной; либо значение невозможно преобразовать в объявленный тип.

Важное фактическое отличие: `departure_location` не имеет ограничения длины/непустоты в GET-схеме. Пробелы обрезаются; пустая строка обычно не найдёт тур. Значения `%` и `_` в SQL `LIKE` имеют специальную семантику.

### `POST /api/tours/search`

Существующий альтернативный поиск через JSON. Все поля необязательные; `{}` возвращает все активные туры. Применённые фильтры соединяются через AND.

| JSON-поле | Тип | Ограничения |
|---|---|---|
| `interests` | array of strings | До 10 тегов, достаточно одного совпадения. По умолчанию `[]` |
| `max_price_kgs` | integer или null | `>= 0`; только верхняя граница цены |
| `destination_id` | integer или null | `> 0` |
| `min_duration_days` | integer или null | `>= 1` |
| `max_duration_days` | integer или null | `>= 1` |
| `departure_location` | string или null | длина 1–150 символов согласно Pydantic-схеме |

Пример запроса:

```json
{
  "max_price_kgs": 3000,
  "destination_id": 4,
  "min_duration_days": 1,
  "max_duration_days": 2,
  "departure_location": "Бишкек"
}
```

Ответ — массив `TourResponse`, отсортированный по цене. `interest` и минимальная цена в этой POST-схеме не реализованы. При обратном диапазоне длительности вернётся `422`. `max_price_kgs` в POST имеет тип integer, в отличие от float-параметров GET.

Пример ответа: массив тех же объектов `TourResponse`, что и для `GET /api/tours`; если совпадений нет — `[]`.

## 5. Destinations

### Объект `Destination`

| Поле | Тип | Nullable/optional | Назначение |
|---|---|---|---|
| `id` | integer | Нет | ID направления |
| `name` | string | Нет | Название |
| `region` | string | Да | Регион |
| `description` | string | Да | Описание |

### `GET /api/destinations`

Возвращает все направления из SQLite, независимо от наличия активных туров. Ответ — массив `Destination`; пустая база даст `[]`.

Пример фактической записи:

```json
[
  {"id": 1, "name": "Иссык-Куль", "region": null, "description": null}
]
```

### `GET /api/destinations/{destination_id}`

Возвращает один объект `Destination`.

- `200` — направление найдено.
- `404` — `{"detail":"Destination not found"}`.
- `422` — ID нельзя преобразовать в integer.

Пример: `GET /api/destinations/1`.

Пример ответа: `{ "id": 1, "name": "Иссык-Куль", "region": null, "description": null }`.

### `GET /api/destinations/{destination_id}/tours`

Возвращает массив активных туров направления; элементы — `TourResponse`, упорядоченные по ID.

- `200` — направление существует; если активных туров нет, ответ `[]`.
- `404` — направление не существует: `{"detail":"Destination not found"}`.
- `422` — ID некорректен по типу.

Пример: `GET /api/destinations/1/tours`.
Пример непустого ответа — массив объектов `TourResponse`; если направление существует, но активных туров нет, фактический ответ `[]`.

## 6. Companies

### Объект `Company`

| Поле | Тип | Nullable/optional | Назначение |
|---|---|---|---|
| `id` | integer | Нет | ID компании |
| `name` | string | Нет | Название |
| `description` | string | Да | Описание |
| `phone` | string | Да | Телефон |
| `email` | string | Да | Email |
| `website` | string | Да | Сайт |
| `tours` | array of `TourResponse` | Нет; по схеме default `[]` | Только активные туры в этих публичных ответах |

### `GET /api/companies`

Возвращает все компании по ID. В `tours` у каждой компании включены только активные предложения; компания без активных туров остаётся в списке с `tours: []`.

Пример фактической записи (поля контактов nullable):

```json
[
  {
    "id": 1,
    "name": "Boorsok travel",
    "description": null,
    "phone": null,
    "email": null,
    "website": null,
    "tours": [
      {
        "id": 1,
        "title": "Ара Көл Шоу - Саякат",
        "description": "Трансфер, проживание, гид, каттама",
        "price_kgs": 1800,
        "duration_days": 2,
        "departure_location": "Бишкек",
        "interests": "Озёра, Горы",
        "company_id": 1,
        "destination_id": 1,
        "company_name": "Boorsok travel",
        "destination_name": "Иссык-Куль"
      }
    ]
  }
]
```

### `GET /api/companies/{company_id}`

Возвращает `Company` с контактными полями и активными турами.

- `200` — компания найдена.
- `404` — `{"detail":"Company not found"}`.
- `422` — ID нельзя преобразовать в integer.

Пример: `GET /api/companies/1`.

Пример ответа — один объект из примера `GET /api/companies`, включая массив `tours`.

### `GET /api/companies/{company_id}/tours`

Возвращает массив активных туров компании как `TourResponse`.

- `200` — компания существует; если активных туров нет, `[]`.
- `404` — компания не существует: `{"detail":"Company not found"}`.
- `422` — ID некорректен по типу.

Пример: `GET /api/companies/1/tours`.
Пример ответа — массив объектов `TourResponse`; если компания существует, но активных туров нет, ответ `[]`.

## 7. Applications

Публично доступен только `POST /api/applications`. Публичного GET-маршрута для чтения заявок нет.

### Запрос `POST /api/applications`

Тело `ApplicationCreate`:

| Поле | Тип | Обязательное | Ограничения |
|---|---|---:|---|
| `tour_id` | integer | Да | `> 0`; должен указывать на активный тур |
| `full_name` | string | Да | 1–150 символов; обрезаются пробелы; пустая строка после обрезки запрещена |
| `phone` | string | Да | 1–30 символов; обрезаются пробелы; пустая строка после обрезки запрещена |
| `people_count` | integer | Да | `> 0` |
| `travel_date` | string/date | Да | Дата ISO `YYYY-MM-DD` |
| `message` | string или null | Нет | Максимум 2000 символов; default `null` |

Пример запроса:

```json
{
  "tour_id": 1,
  "full_name": "Имя Фамилия",
  "phone": "+996700123456",
  "people_count": 2,
  "travel_date": "2026-12-20",
  "message": "Есть вопрос по поездке"
}
```

Успех — `201 Created`. Запись сохраняется в таблицу `applications`; API отображает `full_name` из внутреннего столбца `customer_name`, явно устанавливает `status: "pending"`, а `id` и `created_at` формируются базой/моделью. Ответные поля: `id`, `full_name`, `phone`, `people_count`, `travel_date`, `message`, `status`, `tour_id`, `created_at`. В response-схеме `travel_date`, `message` и `tour_id` допускают null для старых записей; новая заявка через endpoint всегда привязана к существующему активному туру.

Шаблон ответа (значения в угловых скобках заменяются сервером/данными запроса):

```json
{
  "id": "<ID созданной записи>",
  "full_name": "<значение full_name из запроса>",
  "phone": "<значение phone из запроса>",
  "people_count": 2,
  "travel_date": "2026-12-20",
  "message": "Есть вопрос по поездке",
  "status": "pending",
  "tour_id": 1,
  "created_at": "<дата-время создания>"
}
```

`id` в фактическом ответе — integer, `created_at` — datetime. Угловые скобки в шаблоне — поясняющие placeholders, не отправляйте их как значения.

Ошибки:

- `404` с `{"detail":"Active tour not found"}` — тура нет или он неактивен.
- `422` — отсутствующее/невалидное поле, неверная дата или нарушение ограничений.
- `500` с `{"detail":"Could not save application"}` — SQLAlchemy-ошибка при записи; выполняется rollback.

Endpoint создаёт только заявку-обращение. Он не подтверждает наличие мест, бронирование или оплату.

## 8. Plan My Trip

### `POST /api/plan-trip`

Тело `PlanTripRequest`:

| Поле | Тип | Обязательное | Ограничения |
|---|---|---:|---|
| `budget_kgs` | number (float) | Да | `> 0` |
| `duration_days` | integer | Да | `> 0` |
| `people_count` | integer | Да | `> 0` |
| `departure_location` | string | Да | 1–150 символов; пробелы по краям обрезаются; итог не должен быть пустым |
| `interests` | array of strings | Да | До 10 значений; пробелы по краям убираются, пустые элементы запрещены; пустой массив разрешён |
| `travel_date` | string/date | Да | ISO `YYYY-MM-DD` |

Пример запроса:

```json
{
  "budget_kgs": 10000,
  "duration_days": 2,
  "people_count": 2,
  "departure_location": "Бишкек",
  "interests": ["Горы", "Озёра"],
  "travel_date": "2026-12-20"
}
```

### Фактический алгоритм

1. Из SQLite выбираются только активные туры.
2. Применяются ограничения: `price_kgs <= budget_kgs`, `duration_days <= duration_days` из запроса и место отправления через case-insensitive SQL `ILIKE`.
3. Если передан непустой список интересов, тур остаётся, если совпал **хотя бы один** тег (OR; точное совпадение отдельного CSV-тега после нормализации интересов).
4. Варианты упорядочены по цене, затем по ID.
5. Для каждого тура возвращаются данные компании и направления, если связи существуют.

### Ответ `PlanTripResponse`

| Поле | Тип | Назначение |
|---|---|---|
| `message` | string | Сообщение о результатах |
| `budget_kgs` | number | Бюджет из запроса |
| `people_count` | integer | Число людей из запроса |
| `travel_date` | date | Дата из запроса |
| `availability_note` | string | Предупреждение, что расписание и наличие не подтверждены |
| `options` | array of `PlanTripOption` | Подобранные варианты; при отсутствии совпадений `[]` |

Каждый `PlanTripOption` содержит `tour_id`, `title`, `description`, `price_kgs`, `duration_days`, `departure_location`, `interests` (массив тегов), `company_name`, `destination_id`, `destination_name`, `destination_region`, `destination_description`, `estimated_total_kgs`, `price_note`.

Пример фактического варианта из текущих данных (массив может содержать и другие варианты):

```json
{
  "tour_id": 8,
  "title": "Женский тур в Чункурчак",
  "description": "Трансфер, гид",
  "price_kgs": 890,
  "duration_days": 1,
  "departure_location": "Бишкек",
  "interests": ["Горы"],
  "company_name": "Barakat Sisters KG",
  "destination_id": 7,
  "destination_name": "Чункурчак",
  "destination_region": null,
  "destination_description": null,
  "estimated_total_kgs": null,
  "price_note": "В базе указана цена тура, но не указано, является ли она ценой за одного человека. Итог для группы не рассчитан."
}
```

Полный пример ответа с одним фактическим совпадением для запроса `budget_kgs: 890`, `duration_days: 1`, `people_count: 2`, `departure_location: "Бишкек"`, `interests: ["Горы"]`, `travel_date: "2026-12-20"`:

```json
{
  "message": "Найдены варианты, соответствующие заданным параметрам.",
  "budget_kgs": 890.0,
  "people_count": 2,
  "travel_date": "2026-12-20",
  "availability_note": "Даты отправления и наличие мест не хранятся в базе и не подтверждены.",
  "options": [
    {
      "tour_id": 8,
      "title": "Женский тур в Чункурчак",
      "description": "Трансфер, гид",
      "price_kgs": 890,
      "duration_days": 1,
      "departure_location": "Бишкек",
      "interests": ["Горы"],
      "company_name": "Barakat Sisters KG",
      "destination_id": 7,
      "destination_name": "Чункурчак",
      "destination_region": null,
      "destination_description": null,
      "estimated_total_kgs": null,
      "price_note": "В базе указана цена тура, но не указано, является ли она ценой за одного человека. Итог для группы не рассчитан."
    }
  ]
}
```

Если результатов нет, HTTP-статус остаётся `200`, `options` равно `[]`, а `message` предлагает изменить параметры. Невалидные поля тела дают `422`.

### Финансовые и календарные ограничения

- В модели есть только `price_kgs`; нет признака, что цена указана за одного человека или за группу. API **не умножает** её на `people_count`; `estimated_total_kgs` всегда `null`, а `price_note` поясняет причину.
- Бюджетный фильтр всё же сравнивает хранимое `price_kgs` напрямую с `budget_kgs`. Поэтому подбор не подтверждает, что бюджет достаточен для всей группы, если цена фактически окажется ценой за человека.
- `people_count` возвращается, но не влияет на фильтрацию.
- `travel_date` возвращается, но не фильтрует варианты: у `Tour` нет дат/расписания отправлений. `availability_note` прямо говорит, что дата и наличие мест не подтверждены.
- Endpoint не создаёт заявку автоматически.

## 9. Дополнительный endpoint рекомендаций

### `POST /api/trips/recommend`

Этот endpoint существует отдельно от `/api/plan-trip` и возвращает массив `RecommendationResponse` (поля `TourResponse` плюс `match_score` и `reasons`).

Все поля `TripPlanRequest` необязательны:

| Поле | Тип | Ограничения |
|---|---|---|
| `budget_kgs` | integer или null | `>= 0` |
| `duration_days` | integer или null | 1–60 |
| `departure_location` | string или null | длина 1–150 |
| `interests` | array of strings | default `[]`, до 10 |

Пример запроса:

```json
{
  "budget_kgs": 10000,
  "duration_days": 1,
  "departure_location": "Бишкек",
  "interests": ["Горы"]
}
```

Ответ — массив `RecommendationResponse`. Пример фактического первого элемента для запроса выше и текущих данных:

```json
[
  {
    "id": 8,
    "title": "Женский тур в Чункурчак",
    "description": "Трансфер, гид",
    "price_kgs": 890,
    "duration_days": 1,
    "departure_location": "Бишкек",
    "interests": "Горы",
    "company_id": 8,
    "destination_id": 7,
    "company_name": "Barakat Sisters KG",
    "destination_name": "Чункурчак",
    "match_score": 100,
    "reasons": [
      "Стоимость укладывается в указанный бюджет",
      "Совпали интересы: горы",
      "Продолжительность совпадает с желаемой",
      "Совпадает место отправления"
    ]
  }
]
```

Бюджет — жёсткий потолок: более дорогие туры исключаются. Остальные критерии влияют на рейтинг по весам бюджет 40%, интересы 30%, длительность 20%, отправление 10%; используются только веса переданных критериев с перенормированием. Несовпадение интересов/места/длительности не обязательно исключает тур. При пустом теле endpoint возвращает `422` с `Provide at least one planning preference`. Иначе ответ `200` — массив, в том числе `[]`.

## 10. Объект Application

| Поле ответа | Тип | Nullable/optional | Источник/назначение |
|---|---|---|---|
| `id` | integer | Нет | ID записи |
| `full_name` | string | Нет | API-имя; в модели хранится как `customer_name` |
| `phone` | string | Нет | Контакт заявителя |
| `people_count` | integer | Нет | Число участников |
| `travel_date` | date | Да в response-модели | Желаемая дата |
| `message` | string | Да | Комментарий |
| `status` | string | Нет | Для новых заявок через API — `pending` |
| `tour_id` | integer | Да в response-модели | Связанный тур; nullable для исторических строк |
| `created_at` | datetime | Нет | Время создания из ORM default `datetime.utcnow` |

Статус на уровне SQLAlchemy-модели по умолчанию — `new`, но endpoint POST явно записывает `pending`. В базе могут встречаться оба значения для записей, созданных разными путями/версиями.

## 11. JavaScript `fetch()`

Задайте backend URL для конкретного окружения. Не используйте временный tunnel URL как постоянный адрес.

```js
const API_BASE_URL = "https://YOUR-BACKEND-URL";
```

### 1. Список туров

```js
const tours = await fetch(`${API_BASE_URL}/api/tours`).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
});
```

### 2. Поиск с несколькими интересами

```js
const params = new URLSearchParams({
  min_price_kgs: "1500",
  max_price_kgs: "10000",
  min_duration_days: "1",
  max_duration_days: "3",
  departure_location: "Бишкек",
});
params.append("interest", "Горы");
params.append("interest", "Озёра");

const results = await fetch(`${API_BASE_URL}/api/tours/search?${params}`).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
});
```

### 3. Детали тура

```js
const tour = await fetch(`${API_BASE_URL}/api/tours/1`).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
});
```

### 4. Направления

```js
const destinations = await fetch(`${API_BASE_URL}/api/destinations`).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
});
```

### 5. Компании

```js
const companies = await fetch(`${API_BASE_URL}/api/companies`).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
});
```

### 6. Создать заявку

```js
const application = await fetch(`${API_BASE_URL}/api/applications`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    tour_id: 1,
    full_name: "Имя Фамилия",
    phone: "+996700123456",
    people_count: 2,
    travel_date: "2026-12-20",
    message: "Есть вопрос по поездке",
  }),
}).then(async (r) => {
  const body = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(body));
  return body;
});
```

### 7. Plan My Trip

```js
const plan = await fetch(`${API_BASE_URL}/api/plan-trip`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    budget_kgs: 10000,
    duration_days: 2,
    people_count: 2,
    departure_location: "Бишкек",
    interests: ["Горы", "Озёра"],
    travel_date: "2026-12-20",
  }),
}).then(async (r) => {
  const body = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(body));
  return body;
});
```

## 12. Доступ, безопасность и границы продукта

- Авторизация и роли не реализованы. Каталог, компании, направления, поиск и Plan My Trip публичны.
- Создание заявки тоже публичное; предусмотренных API-защит от спама/лимитов запросов в текущем коде нет.
- Персональные данные принимаются в `POST /api/applications`. Публичного GET для чтения заявок нет.
- Онлайн-оплаты нет. `POST /api/applications` создаёт обращение, а не подтверждённое бронирование.
- Наличие мест и расписание отправлений не хранятся и не проверяются.
- Цена в каталоге — целое число KGS без сведений о basis (за человека или за группу). Plan My Trip не рассчитывает подтверждённый итог для группы.
- Фото, программа тура, включённые услуги отдельными структурированными полями в текущих моделях/API не представлены.
- Списки возвращаются целиком, пагинации в текущих endpoints нет.
- SQLite включена с enforcement внешних ключей на соединениях. При этом FK-модельные поля допускают NULL; response-заявки также допускают nullable `tour_id` и `travel_date` для исторических строк.
- CORS не заменяет авторизацию. Текущий API не использует токены и cookies. Настройки `CORS_ORIGINS` описаны в разделе «Настройка Render».

## 13. Источники контракта и неизвестные данные

Контракт основан на текущих `main.py`, `schemas.py`, `models.py`, `database.py` и существующей SQLite-базе. На момент чтения база содержала 10 туров, 9 компаний, 7 направлений и 2 заявки; состав каталога может измениться. Контакты компании, регионы и описания направлений могут быть `null`. Неизвестные поля (например, расписание, наличие, цена за человека) backend не вычисляет и не гарантирует.

## 14. AI-консьерж

`POST /api/chat` принимает JSON с обязательным полем `message` (строка от 1 до 1000 символов, пробельные строки запрещены). История не сохраняется. Запрос отправляется только на Backend.

```json
{"message":"Хочу в горы на один день до 2000 сом"}
```

Пример ответа на каталоге после заполнения базы

```json
{
  "reply": "AI сейчас недоступен, используется каталог. Вот варианты из каталога. Цена взята из базы, её условия и наличие мест уточняйте у компании.",
  "recommended_tours": [
    {
      "id": 8,
      "title": "Женский тур в Чункурчак",
      "description": "Трансфер, гид",
      "price_kgs": 890,
      "duration_days": 1,
      "departure_location": "Бишкек",
      "interests": "Горы",
      "company_id": 8,
      "destination_id": 7,
      "company_name": "Barakat Sisters KG",
      "destination_name": "Чункурчак"
    }
  ],
  "source": "fallback"
}
```

| Поле | Значение |
| --- | --- |
| reply | Текст на выбранном языке, по умолчанию на русском. |
| recommended_tours | До 5 объектов TourResponse из SQLite, возможен пустой список. |
| source | `gemini` при успешном ответе Gemini, `fallback` при работе без него. |

Gemini выделяет намерение и параметры из сообщения с учётом названий из каталога. Точная длительность и верхняя граница длительности применяются отдельно. Backend проверяет параметры и ищет активные туры через SQLAlchemy. Карточки и цены всегда берутся из SQLite. При отсутствии вариантов ответ указывает ограничение, на котором закончились совпадения. Итог для группы, расписание и наличие мест не проверяются. При недоступности Gemini используется локальный разбор распространённых формулировок и тот же поиск. Сложные формулировки могут потребовать уточнения.

Для общих вопросов о подготовке Gemini может вернуть содержательный текст без карточек. Backend отклоняет ответы с признаками коммерческих утверждений, ссылками и ценами и использует локальный совет. Эта проверка эвристическая, поэтому сведения о конкретных предложениях следует брать только из карточек.

HTTP 200 возвращает ответ, 422 означает ошибку валидации, 429 означает превышение лимита. Для чата действует лимит 5 запросов в минуту на адрес, а для Gemini 30 в минуту и 200 за скользящие сутки на процесс. При 429 повторите запрос позже с учётом Retry-After. Лимиты хранятся в памяти, сбрасываются при перезапуске и не суммируются между процессами. За прокси адрес зависит от настроек доверенных прокси Uvicorn. Не доверяйте произвольному X-Forwarded-For. Для нескольких процессов потребуется общий лимитер на инфраструктуре.

Настройте на сервере `GEMINI_API_KEY` и `GEMINI_MODEL`. Ключ не передаётся в браузер. Без переменных работает резервный режим. Рекомендуемый вариант для проверки бесплатного тарифа — `gemini-3.1-flash-lite`. Доступность и квоты зависят от проекта и региона, проверьте список моделей в AI Studio и выполните пробный запрос. Бесплатный тариф может использовать данные для улучшения продуктов Google. Не отправляйте персональные данные в чат.

Frontend должен показывать индикатор загрузки, обрабатывать 422 и 429 и сетевые ошибки. Карточки строятся только из `recommended_tours`, а `reply` следует выводить как текст. Пример

```javascript
const API_BASE_URL = "https://YOUR-BACKEND-URL";
async function sendChat(message) {
  const response = await fetch(API_BASE_URL + "/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(response.status === 429 ? "Слишком много запросов" : "Ошибка запроса");
  return data;
}
```

Frontend не обращается к Gemini напрямую. Создание заявки выполняется отдельно через `POST /api/applications`.
