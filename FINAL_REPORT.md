# Lost Time Tracker - Final Project Documentation

## 1. Project Introduction
Lost Time Tracker is an innovative digital wellbeing and productivity mobile application designed to help individuals combat digital distractions, effectively manage their screen time, and maintain emotional equilibrium. In the modern era, excessive smartphone usage and digital procrastination have become pervasive issues, often leading to decreased productivity and heightened stress levels. Lost Time Tracker addresses this by providing a comprehensive suite of tools that combines productivity monitoring, motivational reinforcement, and relaxation techniques. Built with a robust technology stack including React Native and Firebase, the application offers real-time analytics, accountability partnerships, and guided mindfulness exercises, establishing a holistic approach to digital health.

## 2. Problem Statement
With the rapid integration of digital devices into daily life, users frequently struggle with digital addiction and poor time management. A significant portion of time is inadvertently lost to non-productive screen time, leading to procrastination, reduced academic or professional output, and increased anxiety. Existing applications often focus solely on tracking usage without providing actionable emotional support or accountability mechanisms. There is a pressing need for a unified platform that not only tracks "lost time" but also actively assists the user in regaining focus through relaxation modules (Calm Down Mode) and social accountability, without requiring complex backend setups.

## 3. Proposed Solution
The proposed solution is the Lost Time Tracker mobile application. It actively monitors user productivity by categorizing time into productive and non-productive segments. To provide immediate intervention during moments of digital overwhelm, the app features a "Calm Down Mode" offering guided breathing exercises, relaxation sounds, and grounding techniques. Additionally, it implements an "Accountability Partner" module, enabling users to link their progress with peers via email invitations, fostering mutual encouragement. By visualizing data through intuitive charts and offering AI-driven motivational insights, the app guides users towards healthier digital habits and sustained productivity.

## 4. Objectives
*   To develop a cross-platform mobile application that accurately tracks daily and weekly productivity metrics.
*   To seamlessly integrate Firebase Authentication and Realtime Database for secure, real-time data synchronization.
*   To implement visual analytics using charting libraries to differentiate between productive and wasted time.
*   To provide mindfulness and emotional regulation tools via a dedicated "Calm Down Mode".
*   To establish an Accountability Partner system utilizing EmailJS for automated email invitations.
*   To design a responsive, intuitive, and modern User Interface ensuring high user engagement.

## 5. Scope of the System
The system encompasses user registration, authentication, goal setting, time tracking, analytics visualization, mindfulness exercises, and peer accountability. It is scoped exclusively as a mobile client application (Android and iOS compatible via React Native) interacting directly with Firebase cloud services, explicitly omitting custom backend servers like Node.js or Express.js. The app handles local device storage for offline resilience, integrates external APIs for generative AI motivational insights, and relies on GitHub for hosting static media assets to minimize the app's initial download payload.

## 6. Technologies Used
*   **Frontend Framework**: React Native (with Expo)
*   **Authentication**: Firebase Authentication
*   **Database**: Firebase Realtime Database (Firestore)
*   **Data Visualization**: Chart.js (React Native implementation)
*   **Email Services**: EmailJS (@emailjs/react-native)
*   **Asset Hosting**: GitHub (Raw Content Delivery)
*   **IDE**: Visual Studio Code
*   **Version Control**: Git and GitHub
*   **AI Integration**: Google Generative AI (Gemini API)

## 7. Why Each Technology Was Chosen
*   **React Native**: Chosen for its "write once, run anywhere" capability, allowing simultaneous deployment to both iOS and Android platforms using a single JavaScript/TypeScript codebase. It provides near-native performance and a rich ecosystem of UI components.
*   **Firebase Authentication**: Selected for its highly secure, ready-to-use authentication flows, supporting email/password sign-ins with robust session management, eliminating the need for building custom authentication logic.
*   **Firebase Realtime Database (Firestore)**: Chosen for its seamless real-time data synchronization capabilities. Its NoSQL document-based structure allows for flexible data modeling, which is crucial for tracking dynamic user activity logs and accountability partnerships without a dedicated Node.js backend.
*   **Chart.js (React Native integration)**: Selected to provide visually appealing, interactive, and comprehensible graphical representations of user data, such as bar charts and line graphs comparing productive vs. wasted time.
*   **EmailJS**: Integrated because it allows sending automated emails directly from the client-side code without requiring a backend server. This perfectly fits the serverless architecture for the Accountability Partner invitation flow.
*   **GitHub (Asset Hosting)**: Used as a decentralized Content Delivery Network (CDN) to host images and audio files. This significantly reduces the application's bundle size and allows for dynamic updating of assets without releasing new app versions.
*   **Visual Studio Code**: The preferred IDE due to its unparalleled support for JavaScript/TypeScript, rich extension marketplace, and integrated debugging tools for React Native.

## 8. System Architecture
The application follows a Serverless Client-Cloud architecture. The presentation layer is built using React Native, managing local state and rendering the User Interface. The application logic resides entirely within the mobile client. Data persistence, authentication, and real-time event triggering are offloaded directly to Firebase as a Backend-as-a-Service (BaaS). EmailJS acts as a distinct third-party service triggered by the client for notifications. GitHub serves as an external storage bucket providing raw static assets (images, audio) directly to the presentation layer via HTTP GET requests. There is no middleware or intermediate server (no Express.js/Node.js backend), ensuring low latency and reduced operational overhead.

## 9. Complete Feature Explanation
*   **User Authentication**: Secure signup and login workflows with session persistence.
*   **Onboarding & Goal Setting**: Guided flow for users to define primary productivity goals, utilizing GitHub-hosted illustration assets.
*   **Dashboard**: A centralized hub displaying today's overview, current active goals, and quick access to major modules.
*   **Time Tracking**: Interfaces to log specific activities, categorizing them into productive workflows or non-productive distractions.
*   **Analytics Visualization**: Graphical interfaces rendering Chart.js diagrams that visually breakdown daily and weekly usage trends.
*   **Calm Down Mode**: A dedicated suite containing deep sleep rhythms, pattern memory games, gratitude walks, and glow-catch exercises designed to reduce anxiety.
*   **Accountability Partner**: A system to link user accounts. Users generate an invitation, sent via EmailJS, which, when accepted, allows partners to view each other's productivity metrics.
*   **AI Chatbot**: An integrated conversational agent providing personalized motivational support and productivity tips.
*   **Journal & Brain Dump**: Spaces for users to externalize their thoughts, securely saved in the Firebase database.

## 10. User Roles and Permissions
The system currently operates on a single-tier user role architecture. Every registered individual is a standard "User".
*   **User Permissions**: Can create and edit personal profiles, log time, access analytics, utilize Calm Down modules, and send/receive Accountability Partner invitations.
*   **Data Access**: Users have read/write access exclusively to their own data documents. Through the Accountability Partner feature, they are granted read-only access to specifically shared metric summaries of their linked partners. Firebase Security Rules enforce these strict isolation constraints.

## 11. Functional Requirements
*   The system shall allow users to register an account using a valid email and password.
*   The system shall provide an interface to categorize daily tasks as either 'Productive' or 'Wasted'.
*   The system shall render graphical charts summarizing time distribution over a 7-day period.
*   The system shall allow users to initiate an accountability partnership by entering an email address.
*   The system shall dispatch an automated email via EmailJS containing a partnership invitation.
*   The system shall feature a 'Calm Down' interface playing GitHub-hosted audio files for relaxation.
*   The system shall maintain real-time synchronization of partner data using Firebase listeners.

## 12. Non-Functional Requirements
*   **Performance**: The dashboard must load and display user metrics within 2 seconds under standard network conditions.
*   **Usability**: The UI should be highly intuitive, adhering to mobile accessibility standards and utilizing a consistent color scheme (e.g., Charcoal Blue, Lilac).
*   **Reliability**: The application must handle network drops gracefully, utilizing local caching to prevent UI freezing.
*   **Scalability**: The database architecture must efficiently handle concurrent read/write operations from thousands of users, leveraging Firebase's inherent scaling capabilities.
*   **Security**: Passwords must be cryptographically hashed (handled natively by Firebase Auth), and database read/writes must be restricted via robust security rules.

## 13. Software Requirements
*   **Operating System**: macOS (for development environment)
*   **Runtime Environment**: Node.js (strictly for running the Expo CLI and React Native packager locally during development, NOT used as an application backend).
*   **Package Manager**: npm
*   **Mobile OS**: iOS 13.0+ or Android 8.0+ for end-user deployment.

## 14. Hardware Requirements
*   **Development**: A machine with minimum 8GB RAM (16GB recommended), SSD storage, and an active internet connection.
*   **End-User Device**: A modern smartphone with at least 2GB of RAM, 50MB of available storage, and network connectivity capabilities.

## 15. Development Environment Setup
The development environment was orchestrated on a macOS machine using Visual Studio Code. The project was initialized utilizing the Expo CLI to scaffold the React Native architecture. Dependencies were installed via `npm install`, including navigation libraries (`expo-router`), Firebase SDK, EmailJS SDK, and UI icon sets. The environment utilizes a local `.env` file to securely store sensitive configuration keys (Firebase API keys, EmailJS service IDs) which are dynamically injected into the application during the build process. The Expo Go application was utilized on physical devices for real-time hot-reloading and testing.

## 16. Firebase Configuration
Firebase was integrated by creating a project in the Firebase Console and registering a web/mobile app instance. The configuration object, containing the `apiKey`, `authDomain`, `projectId`, and `storageBucket`, was meticulously incorporated into `firebaseConfig.ts`. To ensure reliable session management in the React Native environment, Firebase Auth was initialized utilizing `getReactNativePersistence` wrapped around `@react-native-async-storage/async-storage`. The `getFirestore` module was instantiated to manage all database interactions, serving as the core lifeline for data persistence.

## 17. Authentication Flow
The authentication flow leverages Firebase Authentication. When a user registers via the Signup screen, the app invokes `createUserWithEmailAndPassword`. Upon success, a foundational user document is instantiated in the `users` database collection to store profile metadata. For login, `signInWithEmailAndPassword` is executed. The application utilizes a global state/context mechanism (often managed in the layout routing layer) to listen to `onAuthStateChanged`. This listener dynamically dictates navigation; unauthenticated users are restricted to the Auth Stack (Login/Signup), while authenticated users are smoothly transitioned to the Main App Stack (Dashboard).

## 18. Database Structure
The application utilizes a robust, NoSQL document-oriented structure in Firebase Realtime Database (Firestore). Key collections include:
*   `users`: Stores profile information (Name, Email, Preferences). Document ID matches the Auth UID.
*   `activities`: Logs individual time entries. Fields include `userId`, `type` (Productive/Wasted), `duration`, and `timestamp`.
*   `goals` / `user_goals`: Tracks custom and predefined user objectives.
*   `invitations`: Manages Accountability Partner requests. Contains `senderId`, `receiverEmail`, `status` (pending/accepted), and timestamp.
*   `partnerships`: Linking tables connecting two User IDs once an invitation is accepted.
*   `app_usage` & `daily_logs`: Aggregated analytical data utilized for chart generation.

## 19. API and External Service Integration
To enhance functionality without backend overhead, the application integrates third-party services. The Google Generative AI (Gemini) API is connected via a dedicated `geminiService.ts` to power the AI Chatbot, processing user inputs and returning contextual productivity advice. This is executed via direct HTTP requests from the client. EmailJS is instantiated for external communications, specifically the Accountability invitations. The integration relies on secure API keys and template IDs to structure outbound payloads.

## 20. Chart.js Integration
To visually interpret the user's 'Lost Time', the application utilizes Chart.js principles implemented through the `react-native-gifted-charts` library. Within the Insights and Dashboard screens, raw data is fetched from the Firebase `activities` and `app_usage` collections. This data undergoes a transformation algorithm on the client-side to map timestamps to days of the week and aggregate durations. The transformed datasets are then fed into `<BarChart>` and `<LineChart>` components. The charts are heavily customized with the application's color palette (Lilac, Navy Blue) to ensure visual consistency, providing an immediate, clear representation of productivity trends.

## 21. EmailJS Integration
The Accountability Partner system relies on `@emailjs/react-native`. In the `accountability.tsx` module, when a user submits an email address, the app first registers a 'pending' invitation in Firebase. Subsequently, `emailjs.send()` is invoked. The function is configured with a specific `SERVICE_ID`, `TEMPLATE_ID`, and `PUBLIC_KEY`. It passes dynamic template variables, such as the sender's name and a dynamic acceptance link. This setup enables the application to dispatch professional, formatted emails purely from the mobile client, completely bypassing the need for a dedicated SMTP server or Node.js backend.

## 22. GitHub Asset Hosting Explanation
To optimize application size and performance, heavy media assets (images, audio files for Calm Down Mode) are not bundled directly into the application binary. Instead, they are hosted on a public GitHub repository. The application fetches these assets dynamically at runtime using the `raw.githubusercontent.com` CDN links. For instance, in the Onboarding flow and Pattern Memory games, `Image` components receive `uri` props pointing directly to these GitHub URLs. This approach allows for rapid asset replacement without submitting app updates to the App Store or Play Store and significantly reduces the initial installation footprint.

## 23. User Interface Design
The User Interface was meticulously crafted following modern digital wellbeing aesthetic principles. A "Gold Standard" card-based layout was adopted, characterized by centralized, shadow-raised white containers against soft backgrounds. The color palette revolves around a calming Lilac (#B1B2FF), deep professional Navy (#1D2B8A) for primary calls-to-action, and subtle greys. Typography utilizes clean, sans-serif fonts to ensure readability. The design prioritizes whitespace to prevent cognitive overload, which is critical for an application aimed at reducing digital anxiety.

## 24. Navigation Flow
Navigation is orchestrated using `expo-router`, implementing a seamless file-based routing architecture.
*   **Initial Route**: Determines authentication status. Directs to Auth or Main App.
*   **Auth Flow**: Login -> Signup -> Onboarding -> Goals.
*   **Main App (Tab Navigation)**: A bottom tab bar provides persistent access to Home (Dashboard), Insights (Analytics), Chatbot, Instant Calm, and Profile.
*   **Stack Navigation**: Within tabs, users can push deeper into specific screens (e.g., Home -> Accountability -> My Partners) and smoothly pop back, maintaining navigation state and logical hierarchy.

## 25. Dashboard Design
The Dashboard (Home) serves as the command center. It features a greeting header integrated with real-time dynamic data fetching. The primary component is the "Today's Overview" section, which utilizes localized charting to instantly display the ratio of productive to wasted time. Below this, active goals are listed as interactive cards. The layout utilizes sticky headers and scrollable lists to ensure critical information is always visible while allowing access to extensive daily logs.

## 26. Calm Down Mode Design
The Calm Down Mode (`instantcalm.tsx`) is designed as a digital sanctuary. It utilizes full-screen layouts with muted, gradient backgrounds to instantly shift the user's mood. It features interactive modules like the "Gratitude Game" and "Pattern Memory". Audio features utilize `expo-av` to stream relaxation rhythms hosted on GitHub. The UI elements here are purposefully oversized and highly responsive to touch, featuring micro-animations that correspond to breathing rhythms, ensuring a tactile and soothing user experience.

## 27. Accountability Partner Module
Located within the `accountability.tsx` and `my-partners.tsx` screens, this module features a dual-interface. The first allows users to input an email to send an EmailJS invitation. The UI handles pending states gracefully with loading spinners. The second interface, "My Partners", leverages real-time Firebase listeners to display linked users. It renders progress bars comparing a partner's productive time against their wasted time, utilizing horizontal sliders and color-coded metrics (Green for productive, Red for wasted) to provide instant visual accountability.

## 28. Notification and Reminder System
The application utilizes `expo-notifications` to manage the reminder system. Users can configure motivational alerts and time-tracking reminders within the Settings module. The implementation involves requesting explicit device permissions upon onboarding. Notifications are scheduled locally on the device based on user-defined time intervals or specific trigger events (e.g., spending more than 2 hours categorized as 'Wasted Time'). This keeps the user engaged without relying on complex server-side push notification infrastructure.

## 29. Data Security and Privacy
Security is heavily prioritized. Passwords are never stored in plain text; they are managed securely by Firebase Authentication's internal hashing algorithms. User sessions are maintained via encrypted tokens. On the database layer, Firebase Security Rules are explicitly defined so that documents in the `activities` and `users` collections can only be read or modified by the authenticated user whose `uid` matches the document's `userId`. Accountability data sharing is strictly limited to aggregated metrics, preserving the privacy of specific individual activities.

## 30. Validation Techniques
Rigorous client-side validation is implemented to ensure data integrity. In authentication forms, email formats are validated using Regular Expressions (RegEx), and passwords enforce minimum length and complexity requirements. When logging time, input fields strictly accept numerical data, and logical checks prevent logging future times or negative durations. These immediate visual feedbacks prevent erroneous data from ever reaching the Firebase backend, optimizing network usage and database cleanliness.

## 31. Error Handling
The application employs comprehensive Try-Catch blocks across all asynchronous operations, particularly Firebase transactions and EmailJS API calls. When an error occurs (e.g., Network Failure, Invalid Credentials, EmailJS timeout), the catch block intercepts the exception. Instead of application crashes, the system utilizes React Native's `Alert` API or custom toast notifications to display user-friendly error messages. For instance, if an EmailJS configuration fails, the user is prompted to check their internet connection, while technical details are securely logged to the console for debugging.

## 32. State Management Approach
State management is handled primarily through React's native Hooks architecture (`useState`, `useEffect`, `useContext`). Local UI state (e.g., input field text, modal visibility, loading spinners) is managed via `useState`. For global data, such as the authenticated user's profile and real-time database synchronization, the application relies on Firebase's native listener methods (`onSnapshot`). This ensures that the UI automatically re-renders whenever data in the cloud changes, eliminating the need for heavy external state management libraries like Redux.

## 33. Challenges Faced During Development
*   **Real-time Data Synchronization**: Ensuring that the Accountability Partner dashboard updated instantly without requiring manual refreshes or causing infinite re-render loops.
*   **Asset Management**: Initially, bundling numerous high-quality images and audio files caused the React Native application size to bloat significantly, leading to slow build times and performance lags.
*   **Email Automation without a Backend**: Implementing a secure, reliable way to send partner invitations without writing and hosting a custom Node.js server.
*   **Asynchronous State Mismatches**: Dealing with race conditions where the UI attempted to render charts before the Firebase data payload had fully resolved.

## 34. Solutions Implemented
*   **Synchronization**: Transitioned from one-time `getDocs` calls to utilizing Firestore's `onSnapshot` listeners, strategically placed within `useEffect` hooks with proper cleanup functions to prevent memory leaks.
*   **Asset Hosting**: Offloaded all static media to a public GitHub repository, fetching them dynamically via URL URIs. This reduced the app bundle size by over 70%.
*   **Email Automation**: Integrated EmailJS, which provided a secure client-side SDK. Configured email templates dynamically passing variables directly from the React Native state.
*   **Async Mismatches**: Implemented robust conditional rendering and loading state variables (`isLoading`). The UI renders placeholder skeletons or loading spinners until the Firebase Promises resolve successfully.

## 35. Testing Methods
Testing was conducted iteratively throughout the Agile development lifecycle to ensure system robustness. The strategy encompassed Unit Testing for core logical functions, Integration Testing for Firebase and API connectivity, Usability Testing to gauge User Experience (UX), Performance Testing for responsiveness, and Compatibility Testing across different mobile operating systems.

## 36. Unit Testing
Unit testing focused on isolated JavaScript functions, specifically the data transformation algorithms responsible for formatting raw Firebase timestamps into Chart.js compatible arrays. Utility functions validating email formats and calculating productivity percentages were tested with edge cases (e.g., zero values, null inputs) to ensure mathematical accuracy and prevent UI crashes.

## 37. Integration Testing
Integration tests verified the seamless communication between the React Native frontend and external services. Critical tests included verifying that creating a new user in Firebase Auth successfully triggered the creation of a corresponding user document in the Firestore database. EmailJS integration was thoroughly tested to ensure that invitations triggered from the client reliably arrived in the target inbox with the correct dynamic template variables injected.

## 38. Usability Testing
Usability testing was conducted with a small cohort of target users. Participants were asked to complete specific workflows, such as registering, logging a "Wasted Time" activity, and navigating to the Calm Down Mode. Feedback was collected on the intuitiveness of the navigation, the clarity of the charting visuals, and the aesthetic appeal of the Lilac/Navy color scheme. This feedback directly influenced the refinement of the card-based "Gold Standard" UI layouts.

## 39. Performance Testing
Performance testing focused on load times and visual frame rates. The application was profiled using React Native's built-in performance monitors. Optimizations included memoizing heavy functional components (using `React.memo`), ensuring FlatLists utilized proper `keyExtractors` for efficient rendering of long daily logs, and verifying that charts rendered smoothly without stuttering when processing large datasets spanning several weeks.

## 40. Compatibility Testing
To ensure the cross-platform promise of React Native, the application was rigorously tested on both iOS simulators (via Xcode) and Android emulators (via Android Studio), as well as physical devices. Adjustments were made using `Platform.OS` specific code and the `SafeAreaContext` to ensure the UI avoided device notches and rendered flawlessly across varying screen sizes and aspect ratios.

## 41. Screens and Modules Explanation
*   **Login/Signup (`login.tsx`, `signup.tsx`)**: Secure entry points utilizing robust validation and Firebase Auth.
*   **Onboarding (`onboarding.tsx`, `goals.tsx`)**: Interactive carousels using GitHub images to establish user intent.
*   **Home/Dashboard (`home.tsx`)**: Real-time aggregated view of daily progress and active goals.
*   **Insights (`insights.tsx`)**: The analytical core, utilizing React Native Gifted Charts to map productivity visually.
*   **Calm Mode (`instantcalm.tsx`, `glow-catch.tsx`, etc.)**: A suite of interactive, sensory-focused minigames and audio modules for anxiety reduction.
*   **Accountability (`accountability.tsx`, `my-partners.tsx`)**: The social backbone enabling EmailJS invitations and real-time partner metric tracking.
*   **AI Chatbot (`chatbot.tsx`)**: Conversational interface powered by Google Gemini for tailored advice.

## 42. Future Improvements
*   **Gamification**: Implementing a comprehensive achievement badge system and global leaderboards to increase user retention.
*   **Advanced Analytics**: Incorporating machine learning to predict user distraction patterns and proactively suggest Calm Down modes.
*   **Wearable Integration**: Extending the application to Apple Watch and WearOS for seamless time tracking directly from the wrist.
*   **Offline Mode Enhancements**: Deepening local caching mechanisms to allow full chart generation and editing while completely offline.

## 43. Limitations of the Current System
*   **Asset Dependency**: Relying on GitHub for asset hosting means that if the repository structure changes or GitHub experiences downtime, media files will fail to load in the app.
*   **Manual Tracking**: The system currently relies on users to manually input and categorize their time. It does not automatically intercept or monitor other applications running on the device due to strict OS-level privacy sandboxing.
*   **Email Limitations**: The free tier of EmailJS imposes a monthly quota on accountability invitations, which could bottleneck scaling.

## 44. Lessons Learned
The development of Lost Time Tracker provided profound insights into serverless architecture. Successfully building a complex, real-time social feature (Accountability Partners) without a dedicated Node.js backend highlighted the immense capability of combining Firebase Firestore with specialized client-side APIs like EmailJS. Furthermore, managing UI consistency across iOS and Android underscored the importance of establishing a strict, centralized design system (typography, color palettes) early in the development lifecycle.

## 45. Agile Methodology Usage
The project was executed utilizing Agile Software Development principles, specifically the Scrum framework. This allowed for high flexibility and rapid adaptation to challenges. Development was broken down into manageable iterations (Sprints), ensuring that core functionalities (like Authentication and Database connectivity) were robustly established before moving to complex features (like UI Charting and API integration).

## 46. Sprint Planning Explanation
*   **Sprint 1**: Foundation. Scaffolding the React Native app, setting up navigation routing, and integrating Firebase Auth.
*   **Sprint 2**: Database & Logic. Designing Firestore collections, implementing the time-tracking logging mechanisms, and establishing real-time listeners.
*   **Sprint 3**: Visualization & External APIs. Implementing the charting libraries for analytics and integrating the Gemini AI chatbot.
*   **Sprint 4**: Features & Social. Developing the Calm Down modules and configuring EmailJS for the Accountability Partner system.
*   **Sprint 5**: UI/UX Polish & Testing. Standardizing the color palette, hosting assets on GitHub, fixing bugs, and conducting performance profiling.

## 47. GitHub Version Control Process
Git was heavily utilized for source code management. The project maintained a `main` branch for stable, tested code. Feature branching was employed; for instance, the implementation of EmailJS or the Chatbot UI overhaul were conducted on separate, isolated branches. Commit messages were kept descriptive, allowing for easy tracking of feature implementation and bug resolutions. GitHub also uniquely served a dual purpose as both the version control repository and the raw asset CDN.

## 48. Deployment Process
The deployment pipeline involves compiling the React Native JavaScript codebase into native binaries utilizing Expo Application Services (EAS). The environment variables (Firebase keys) are injected securely during the EAS Build process. The resulting `.apk` (for Android) and `.ipa` (for iOS) files are then subjected to final physical device testing. The application is designed to be submitted to the Google Play Console and Apple App Store Connect, passing their respective rigorous review processes regarding privacy (especially concerning the manual time tracking and external API usage).

## 49. Conclusion
The Lost Time Tracker effectively demonstrates the capability of modern serverless mobile development. By synergizing React Native, Firebase, Charting libraries, and EmailJS, the project successfully delivers a robust solution to digital procrastination. It moves beyond mere tracking by actively offering emotional regulation through the Calm Down Mode and fostering social responsibility via Accountability Partners. The rigorous implementation detailed in this report validates the system's architecture, confirming it as a highly capable, scalable, and impactful tool for improving digital wellbeing.
