-- Starting content. The server runs this once, when the projects table is empty.
START TRANSACTION;

INSERT INTO projects (sort_order, title, description, built_with, image, url, repo_url) VALUES
(10, 'ZombCube',
 'Play ZombCube, a 3D fps, zombie-survival game for free online on PC, Xbox, MacOS, tvOS, iOS, and Android.',
 'the Unity Engine', 'zombcube.webp',
 'https://mms-gaming.com/ZombCube/', 'https://github.com/mmhousto/ZombCube'),
(20, 'Paddle Balls',
 'A native mobile arcade game, like pong with gravity! Available on iOS, Android and PC.',
 'Unity Engine and C#', 'paddle-balls.webp',
 'https://mms-gaming.com/Gravity-Balls/', 'https://github.com/mmhousto/Gravity-Balls'),
(30, 'Magnet Destroyer',
 'Play this new, free, casual, arcade game, Magnet Destroyer! Available on iOS and Android.',
 'Unity and Sloyd.ai', 'magnet-destroyer.webp',
 'https://mms-gaming.com/Magnet-Destroyer/', 'https://github.com/mmhousto/Magnet-Destroyer'),
(40, 'MM''s Gaming Community',
 'A place for gamers to play free online games and discuss gaming! If they have an account, as they play they will earn points. Gamers can use the points to get colored backgrounds, image backgrounds, circle trails, fonts, and custom cursors.',
 'XAMPP, MySQL, HTML5, CSS3, JavaScript, Ajax and PHP', 'mms-gaming.webp',
 'https://mms-gaming.com/', 'https://github.com/mmhousto/MMsGaming'),
(50, 'My Stripes',
 'An e-commerce website for a clothing app. A remake of the Ruby on Rails version.',
 'Postgres, Express, React, Node.JS, SCSS, Heroku and JavaScript', 'my-stripes.webp',
 NULL, 'https://github.com/zda17/MyStripesShop---API'),
(60, 'Del Delivery Drivers',
 'A web app, created to compare the prices of different delivery services.',
 'XAMPP, Apache, MySQL, HTML5, CSS3, JavaScript, PHP, and Google Maps API', 'del-delivery-drivers.webp',
 NULL, 'https://github.com/mmhousto/DeliveryDatabase');

INSERT INTO about_lines (sort_order, body) VALUES
(10, 'I love video games! Whether it is playing or developing them. Diving into another world is so fascinating to me.'),
(20, 'My top tech skills are C#, Unity, JavaScript, SQL, HTML, CSS and node.js!'),
(30, 'I am a highly motivated individual, who will stop at nothing until everything is perfect.'),
(40, 'Interested in Software, Game, Mobile, and Web development opportunities using Unity.'),
(50, 'React.JS is the bees knees! It is fast and you only need the basics - HTML, CSS, and JavaScript - and node.JS.'),
(60, 'My first game I ever played was, Mario Party 2, on the N64. One of my favorite games is Borderlands 2.'),
(70, 'I currently work as an Instructor, for GCTC, teaching Programming and Game Development. This strengthens my C# and Unity skills and improves my leadership.'),
(80, 'I love video games and soccer! Messi > Ronaldo');

COMMIT;
