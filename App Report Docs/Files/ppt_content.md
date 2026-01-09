PAPER CONTENT - Paper title    : Extraction of information from bill receipts using optical character recognition
This paper presents a comprehensive methodology for an offline Android application designed to extract and organize information from bill receipts using Optical Character Recognition (OCR). The core challenge addressed is the significant drop in OCR accuracy caused by common issues in receipt images, such as shadows, watermarks, and stamps. The key learning is that effective image pre-processing is crucial for achieving high accuracy in text extraction. The proposed system leverages the OpenCV library for a multi-stage image enhancement process before text recognition. For watermarks and shadows, the system employs a series of transformations including converting the image to grayscale, applying morphological operations, thresholding, and calculating the difference between the original and a processed background image to isolate the text. 

 A unique technique called image bifurcation is introduced for long invoices, where the image is split into two overlapping parts (the first 55% and the last 50%) to ensure no data is lost and font size is manageable for the OCR engine. After pre-processing, the cleaned image is fed into the Tesseract OCR engine, which uses a combination of CNN and LSTM models to recognize and extract the text. Finally, regular expressions are used on the extracted text to pinpoint and store key information like the total amount and date. The system's effectiveness is demonstrated by its high accuracy rates of 97% for small bills and 83% for larger ones. Most importantly, the system proved to be 100% accurate in extracting the critical data points the total amount and the date validating the robustness of the pre processing and targeted data extraction approach. 



PATENT SURVEY
1.	Recommendation Through Conversational AI
Patent Details
•	Patent No: US 10,878,479 B2
•	Date: Dec. 29, 2020
•	Assignee: Microsoft Technology Licensing, LLC

Description
This patent describes a system for providing personalized product and service recommendations to users via a conversational AI. It processes natural language to extract keywords and determine user sentiment, requesting more input if the initial sentiment is not positive. When positive sentiment is detected, it analyzes the user's profile and demographic traits to find related products and provide a relevant, ranked recommendation.
       	
2.  AI-Based Personalized Financial Recommendation Assistant System and Method
Patent Details:
•	Patent No: US 2021/0303973 A1
•	Date: Sep. 30, 2021
•	Assignee: 10353744 Canada Ltd., Kitchener (CA)

Description 
This patent details a computer system that uses artificial intelligence to generate and provide personalized financial recommendations for users of resource management software, such as mobile banking applications. The system's core is built on two separate AI models: one for optimizing user interface ("UI") effectiveness and a second for transaction optimization. A key component is a model mapping module that allows the two models to communicate and mutually update each other, ensuring that financial strategies and UI presentations are tailored to a user's specific behaviors and preferences.

3. Voice Enabled Content Tracker
Patent Details:
•	Patent No: US 11,776,068 B1
•	Date: Oct. 3, 2023
•	Assignee: INTUIT, INC., Mountain View, CA (US)

Description
This patent details techniques and systems for automatically detecting, tracking, and processing specific information based on a user's voice input. The system receives natural language content from a user's audio, and a machine learning model determines if this content includes a particular type of information (e.g., tax deductible expenses). If the information is detected, a second model determines its "temporal association," such as the correct tax filing period. The system then automatically processes the information and notifies the user, who can then view, verify, modify, or remove the processed information through a user interface.


4. Financial Management System
Patent Details:
•	Patent No: US 9,569,755 B2
•	Date: Feb. 14, 2017
•	Assignee: Elizabeth Rose Dyor, Bellevue, WA (US)

Description
This patent describes a financial management system featuring a "Financial Assistant" that facilitates record keeping for online transactions. The assistant intercepts transaction data when a user makes an online purchase. After a successful money transfer, it presents this data to the user in a graphical user interface (GUI), allowing the user to add extra information like categories and notes. The enriched transaction data is then transmitted to a personal financial management program, such as Quicken™ or Microsoft Money.

EXISTING METHODOLOGY
The integrated methodology represents a comprehensive system for data extraction and personalized action, beginning with multi modal data capture from both visual and audio inputs. For visual data, such as physical receipts, the system can process a single scan containing multiple receipts arranged on a grid, using an Image Splitting Module to separate them into individual images. Each separated image then undergoes robust pre-processing with libraries like OpenCV to eliminate artifacts such as shadows and watermarks, while a "bifurcation" technique handles long invoices by splitting them into overlapping segments. Concurrently, the system's voice enabled content tracker processes audio input by converting a user's speech into natural language text. Once the data is digitized, a multi layered machine learning framework begins analysis. A first ML model detects if the input contains specific information, like a tax-deductible expense, while another performs sentiment analysis to determine the user's positive, negative, or neutral disposition. This is further contextualized by a second ML model that determines the information's temporal association, such as the correct tax year, by evaluating the text against user metadata. 
This immediate analysis is combined with insights from a comprehensive user profile, which is built from historical interactions to model user traits, preferences, and demographics. With this deep contextual understanding, the system extracts specific data points using either user verified templates that define data locations or regular expressions for unstructured text. This extracted information is then matched against a backend that includes both a clustered product model populated from crawled business websites and a financial optimization network that determines optimal transaction paths to meet a user's goals. Finally, after ranking potential actions or products, the recommendation is delivered through a uniquely optimized user interface. This output is governed by a dual AI architecture where a generative UI model, which learns the user's preferred presentation style, works with the recommendation engine to present the information in the most effective and persuasive manner possible.


RESEARCH GAP AND ANALYSIS

An analysis of the existing patents and base paper reveals a significant research gap that the FinLead application is uniquely positioned to fill. The current body of work presents siloed solutions, each addressing a specific facet of financial data management without offering a holistic, user centric experience. For instance, the base paper on OCR focuses purely on the technical challenge of text extraction from receipts using Tesseract and OpenCV, but lacks any application-level features like budgeting or financial analysis. Similarly, the patent for an expense report system is tailored for corporate environments, focusing on batch processing of multiple receipts through an innovative "image splitting" technique and rigid, user-verified templates, which lacks the flexibility and real time nature required for personal finance. Other patents are also narrowly focused one details a voice enabled tracker for specific data types like tax expenses but does not integrate other input methods , while another describes a conversational AI for recommending external products, not for analyzing a user's personal financial data.

FinLead bridges these gaps by pioneering a multi-modal, integrated, and intelligent financial companion. Its primary innovation lies in the seamless fusion of three distinct input methods manual, multi lingual voice processing powered by Google Gemini, and advanced receipt scanning with Gemini Vision AI a combination not contemplated by the prior art. Furthermore, while one patent discusses a theoretical dual AI architecture for optimizing UI and financial goals, FinLead introduces a practical and novel Dual Mode System ("Normal" and "Pro"), which adapts the entire user experience to the user's financial literacy, addressing a critical gap in usability. Finally, FinLead's AI Financial Assistant moves beyond simple data capture to offer contextual, conversational insights on the user's actual spending patterns, budget performance, and goals transforming the system from a passive data logger into an active financial advisor. This synthesis of multi modal input, adaptive UX, and a comprehensive AI analytical engine represents a substantial advancement over the fragmented and single-purpose systems described in the existing research.

FINLEAD'S METHODOLOGY
Our proposed methodology for FinLead centers on a comprehensive, AI-powered financial management system designed to be both intelligent and highly user-centric. The core of the system is its unique multi modal transaction entry, which allows users to capture financial data through three distinct channels. The first is a traditional manual entry form for precise control. The second is a sophisticated voice input system powered by Google Gemini's natural language processing, which can understand and parse commands in multiple languages, including English, Tamil, and Hindi, such as "Spent 500 on groceries". The third and most advanced method is receipt scanning, which leverages the Google Gemini Vision AI to perform Optical Character Recognition (OCR). This moves significantly beyond the base paper's Tesseract and OpenCV implementation by intelligently extracting not just the total amount and date, but also handling complexities like discounts, taxes, and merchant names from both printed and handwritten receipts.

A cornerstone of our methodology is the innovative Dual Mode System, designed to adapt to the user's financial literacy. Normal Mode offers a simplified experience focused purely on transaction tracking, making it accessible for beginners. In contrast, Pro Mode unlocks a full suite of advanced tools, including detailed budget management with category-specific limits, rollover amounts, and automated alerts, as well as a robust goal tracking system. 

All captured data is fed into the AI Financial Assistant, a conversational chat interface powered by Google Gemini.. Users can ask questions like, "What was my biggest expense this month?" and receive immediate, data driven insights. The entire system is built on a modern stack using React Native with Expo, with Supabase providing a secure and real-time backend for user data, transaction logs, budgets, and goals. This integrated methodology creates a seamless loop from flexible data capture to intelligent analysis and actionable financial planning, offering a holistic solution that grows with the user. 

CONCLUSION
In conclusion, this work has successfully designed and conceptualized FinLead, a novel AI-powered personal financial management application that directly addresses the significant gaps identified in existing academic and patented technologies. Our analysis of the prior art, including a base paper on OCR and several patents on expense tracking and conversational AI, revealed a landscape of fragmented, single purpose solutions. These systems are limited to either basic text extraction from receipts, rigid corporate expense reporting, specific voice-only data entry, or external product recommendations, failing to provide a comprehensive and user-centric tool for personal finance management. Our proposed methodology for FinLead overcomes these limitations by integrating several key innovations into a single, cohesive platform. We introduced a unique multi-modal input system that synergizes manual entry with advanced AI, leveraging Google Gemini for both multi lingual voice commands and intelligent receipt scanning a significant advancement over the OpenCV and Tesseract methods previously documented. Furthermore, we designed an adaptive Dual Mode System ('Normal' for beginners and 'Pro' for advanced users), a crucial usability feature absent from the analyzed patents. Finally, our AI Financial Assistant transforms the application from a passive data collector into an active financial advisor by offering contextual, conversational analysis of the user’s own spending habits and goals, a stark contrast to patented systems focused on external recommendations. By synthesizing these advanced features, FinLead presents a holistic, intelligent, and scalable solution that redefines the modern personal finance experience, evolving with the user from simple tracking to sophisticated financial planning

REFERENCES
[1] V. Kumar, P. Kaware, P. Singh, and R. Sonkusare, "Extraction of information from bill      ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ receipts using optical character recognition," IEEE Access, 2020.
[2] P. L. Jacobs, C. A. Marlow, and M. D. Erickson, "Financial management system," U.S. Patent ‎ ‎ ‎ ‎ ‎ ‎ 9,569,755, issued February 14, 2017.
[3] J. Nuggehalli, S. S. G. G. Guntupalli, and S. Venkataraman, "Expense report system with ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ receipt image processing," U.S. Patent 9,245,296, issued January 26, 2016.
[4] R. A. S. A. Al-Dhuhli, and A. A. S. A. Al-Aufi, "Voice enabled content tracker," U.S. Patent ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ 11,776,068, issued October 3, 2023.
[5] S. K. Charles, J. D. Stasia, and A. M. Wilson, "Artificial intelligence-based personalized ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎‎‎ ‎ ‎ ‎  financial recommendation assistant system and method," U.S. Patent Application ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎20,210,303,973, filed September 30, 2021.
