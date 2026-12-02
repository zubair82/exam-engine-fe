import React from 'react';
import ThemeToggle from './ThemeToggle';

export interface SscSectionInfo {
  section: string;
  subject: string;
  questions: number;
  maxMarks: number;
  durationMinutes: number;
}

interface SscInstructionsViewProps {
  examTitle: string;
  durationMins: number;
  totalQuestions: number;
  negativeMarking?: string | number;
  sections?: SscSectionInfo[];
  onStartExam: () => void;
}

const DEFAULT_SSC_SUBJECTS = [
  { section: 'PART-A', subject: 'General Intelligence and Reasoning' },
  { section: 'PART-B', subject: 'General Awareness' },
  { section: 'PART-C', subject: 'Quantitative Aptitude' },
  { section: 'PART-D', subject: 'English Comprehension' },
];

export default function SscInstructionsView({
  examTitle,
  durationMins,
  totalQuestions,
  negativeMarking = '0.50',
  sections,
  onStartExam,
}: SscInstructionsViewProps) {
  const safeTotalQuestions = totalQuestions > 0 ? totalQuestions : 100;
  const safeDurationMins = durationMins > 0 ? durationMins : 60;

  const computedSections: SscSectionInfo[] = React.useMemo(() => {
    if (sections && sections.length > 0) return sections;

    const baseQuestions = Math.floor(safeTotalQuestions / DEFAULT_SSC_SUBJECTS.length);
    const remainderQuestions = safeTotalQuestions % DEFAULT_SSC_SUBJECTS.length;
    const baseDuration = Math.max(1, Math.floor(safeDurationMins / DEFAULT_SSC_SUBJECTS.length));
    const remainderDuration = safeDurationMins % DEFAULT_SSC_SUBJECTS.length;

    return DEFAULT_SSC_SUBJECTS.map((item, idx) => {
      const qCount = baseQuestions + (idx < remainderQuestions ? 1 : 0);
      const mins = baseDuration + (idx < remainderDuration ? 1 : 0);
      return {
        section: item.section,
        subject: item.subject,
        questions: qCount,
        maxMarks: qCount * 2,
        durationMinutes: mins,
      };
    });
  }, [sections, safeTotalQuestions, safeDurationMins]);

  const negMarkDisplay = String(negativeMarking || '0.50');

  return (
    <div className="bg-slate-50 dark:bg-[#1a1e29] min-h-screen font-sans text-slate-800 dark:text-slate-200 transition-colors duration-200 flex flex-col">
      {/* Top Blue Header Bar matching SSC CBT Interface */}
      <header className="bg-[#1976d2] dark:bg-[#155a9c] text-white px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-sm sticky top-0 z-20">
        <h1 className="text-sm sm:text-base font-bold tracking-wide">
          Instructions, Terms &amp; Conditions
        </h1>
        <ThemeToggle size="sm" />
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1400px] mx-auto p-3 sm:p-5">
        <div className="bg-white dark:bg-[#222736] border border-slate-200 dark:border-slate-700/70 rounded-md shadow-xs overflow-hidden text-xs sm:text-[13px] leading-relaxed">
          {/* 1. Exam Overview */}
          <div className="grid grid-cols-[34px_1fr] sm:grid-cols-[44px_1fr] border-b border-slate-200 dark:border-slate-700/70">
            <div className="p-3 sm:p-4 text-slate-700 dark:text-slate-300 font-medium border-r border-slate-100 dark:border-slate-700/50">
              1.
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                Exam Overview / परीक्षा का संक्षिप्त विवरण
              </h2>

              <p className="text-blue-700 dark:text-blue-400 font-semibold">
                {examTitle || 'SSC Mock Test'}
              </p>

              <ul className="list-disc pl-5 space-y-1.5 text-slate-800 dark:text-slate-200">
                <li>
                  Duration:{' '}
                  <span className="text-blue-700 dark:text-blue-400 font-semibold">
                    {safeDurationMins} minutes
                  </span>{' '}
                  / समयावधि:{' '}
                  <span className="text-blue-700 dark:text-blue-400 font-semibold">
                    {safeDurationMins} मिनट
                  </span>
                </li>
                <li>
                  Total Questions:{' '}
                  <span className="text-blue-700 dark:text-blue-400 font-semibold">
                    {safeTotalQuestions}
                  </span>{' '}
                  / कुल प्रश्न:{' '}
                  <span className="text-blue-700 dark:text-blue-400 font-semibold">
                    {safeTotalQuestions}
                  </span>
                </li>
                <li>
                  Negative Marking: {negMarkDisplay} marks deducted for each wrong answer. / ऋणात्मक अंकन: प्रत्येक गलत उत्तर पर {negMarkDisplay} अंक काटे जाएंगे।
                </li>
                <li>
                  Number of Sections displayed at any time : / किसी भी समय पर प्रदर्शित अनुभागों की संख्या:
                </li>
              </ul>

              {/* Section Breakdown Table */}
              <div className="overflow-x-auto pt-1 pb-2">
                <table className="w-full border-collapse border border-slate-200 dark:border-slate-700 text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#1e2330] text-slate-800 dark:text-slate-200 font-bold">
                      <th className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-center w-28 sm:w-44">
                        Section
                      </th>
                      <th className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-left">
                        Subject
                      </th>
                      <th className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-center w-36 sm:w-56">
                        Number of Questions
                      </th>
                      <th className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-center w-32 sm:w-52">
                        Maximum Marks
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {computedSections.map((sec) => (
                      <tr
                        key={sec.section}
                        className="hover:bg-slate-50/70 dark:hover:bg-[#1e2330]/50 transition-colors"
                      >
                        <td className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-center font-medium text-slate-800 dark:text-slate-200">
                          {sec.section}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-slate-700 dark:text-slate-300">
                          {sec.subject}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-center text-slate-700 dark:text-slate-300">
                          {sec.questions}
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 px-3 py-2 text-center text-slate-700 dark:text-slate-300">
                          {sec.maxMarks}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 2. Timing & Submission */}
          <div className="grid grid-cols-[34px_1fr] sm:grid-cols-[44px_1fr] border-b border-slate-200 dark:border-slate-700/70">
            <div className="p-3 sm:p-4 text-slate-700 dark:text-slate-300 font-medium border-r border-slate-100 dark:border-slate-700/50">
              2.
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                Timing &amp; Submission / समय और उत्तर जमा करना
              </h2>

              <ul className="list-disc pl-5 space-y-3 text-slate-800 dark:text-slate-200">
                <li>
                  <div className="font-medium">• PART-wise Timing / PART-वार समय:</div>
                  <div className="mt-1 space-y-0.5 text-slate-700 dark:text-slate-300">
                    {computedSections.map((sec) => (
                      <div key={`${sec.section}-en`}>
                        {sec.section}: {sec.durationMinutes} Minutes (+5 Minutes for Specially Abled Candidates)
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 space-y-0.5 text-slate-700 dark:text-slate-300">
                    {computedSections.map((sec) => (
                      <div key={`${sec.section}-hi`}>
                        {sec.section}: {sec.durationMinutes} मिनट (+5 मिनट विशेष रूप से सक्षम अभ्यर्थियों के लिए)
                      </div>
                    ))}
                  </div>
                </li>

                <li>
                  <div>
                    The timer displayed in the top-right corner of the screen is server-controlled and shows the remaining time for the current Part.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    स्क्रीन के ऊपरी दाएँ कोने में प्रदर्शित टाइमर सर्वर-नियंत्रित है और वर्तमान Part के लिए शेष समय दिखाता है।
                  </div>
                </li>

                <li>
                  <div>
                    Once the timer for the current Part is completed, you will be prompted to move to the next Part. The next Part will then be activated with its own individual timer, which will be displayed in the top-right corner of the screen. At the end of the timer for the final Part, the examination will be automatically submitted. No manual submission is required.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    वर्तमान Part का निर्धारित समय समाप्त होने पर, आपको अगले Part में जाने के लिए संकेत दिया जाएगा। इसके बाद अगला Part अपने अलग निर्धारित टाइमर के साथ सक्रिय हो जाएगा, जो स्क्रीन के ऊपरी दाएँ कोने में प्रदर्शित होगा। अंतिम Part का समय समाप्त होने पर परीक्षा स्वतः जमा हो जाएगी। मैनुअल सबमिशन की आवश्यकता नहीं है।
                  </div>
                </li>

                <li>
                  <div>
                    At the end of the examination, you may be asked to take a photo. Ensure that your face is properly aligned within the marked area. After the &quot;Thank you&quot; message is displayed, raise your hand and proceed for exit verification only after receiving approval.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    परीक्षा के अंत में, आपसे एक फोटो लेने के लिए कहा जा सकता है। सुनिश्चित करें कि आपका चेहरा चिन्हित क्षेत्र के भीतर सही प्रकार से दिखाई दे। &quot;Thank you&quot; संदेश दिखाई देने के बाद, अपना हाथ उठाएँ और स्वीकृति मिलने के बाद ही बाहर निकलने की सत्यापन प्रक्रिया पूरी करें।
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* 3. Language */}
          <div className="grid grid-cols-[34px_1fr] sm:grid-cols-[44px_1fr] border-b border-slate-200 dark:border-slate-700/70">
            <div className="p-3 sm:p-4 text-slate-700 dark:text-slate-300 font-medium border-r border-slate-100 dark:border-slate-700/50">
              3.
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                Language / भाषा
              </h2>

              <ul className="list-disc pl-5 space-y-3 text-slate-800 dark:text-slate-200">
                <li>
                  <div>The sections may be displayed in English, Hindi</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    यह अनुभाग अंग्रेजी या हिंदी में प्रदर्शित किए जा सकते हैं।
                  </div>
                </li>
                <li>
                  <div>You can change your selection during the examination.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    आप भाषा चयन परीक्षा के दौरान बदल सकते हैं।
                  </div>
                </li>
                <li>
                  <div>For language-oriented sections, questions will be displayed in the selected language only.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    भाषा आधारित अनुभागों में प्रश्न केवल चयनित भाषा में ही प्रदर्शित होंगे।
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* 4. Navigation */}
          <div className="grid grid-cols-[34px_1fr] sm:grid-cols-[44px_1fr] border-b border-slate-200 dark:border-slate-700/70">
            <div className="p-3 sm:p-4 text-slate-700 dark:text-slate-300 font-medium border-r border-slate-100 dark:border-slate-700/50">
              4.
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                Navigation / नेविगेशन (परीक्षा में चलना)
              </h2>

              <ul className="list-disc pl-5 space-y-3 text-slate-800 dark:text-slate-200">
                <li>
                  <div>
                    Initially, only PART-A will remain active. You will not be able to access PART-B or PART-C or PART-D until PART-A is formally completed.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    प्रारंभ में केवल PART-A ही सक्रिय रहेगा। जब तक PART-A औपचारिक रूप से पूरा नहीं हो जाता, तब तक आप PART-B और PART-C और PART-D तक पहुँच नहीं बना सकेंगे।
                  </div>
                </li>
                <li>
                  <div>
                    PART-B will be activated only after completion of PART-A. After that, you will not be allowed to go back to PART-A. Also, PART-C, PART-D will not be accessible until PART-B is formally completed.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    PART-B केवल PART-A पूरा होने के बाद ही सक्रिय होगा। इसके बाद आपको PART-A में वापस जाने की अनुमति नहीं होगी। साथ ही, जब तक PART-B औपचारिक रूप से पूरा नहीं हो जाता, तब तक PART-C, PART-D भी उपलब्ध नहीं होगा।
                  </div>
                </li>
                <li>
                  <div>
                    PART-C will be activated only after completion of PART-B. After this stage, you will not be allowed to go back to either PART-A or PART-B or PART-D .
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    PART-C केवल PART-B पूरा होने के बाद ही सक्रिय होगा। इस चरण के बाद आपको न तो PART-A में और न ही PART-B, या PART-D में वापस जाने की अनुमति होगी।
                  </div>
                </li>
                <li>
                  <div>
                    PART-D will be activated only after completion of PART-C. After this stage, you will not be allowed to go back to either PART-A or PART-B or PART-C.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    PART-D केवल PART-C पूरा होने के बाद ही सक्रिय होगा। इस चरण के बाद आपको न तो PART-A में और न ही PART-B और न ही PART-C में वापस जाने की अनुमति होगी।
                  </div>
                </li>
                <li>
                  <div>
                    During an active part, you may move freely between questions in any order by clicking on the question numbers, wherever enabled on the screen. This movement is allowed only within the currently active part.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    किसी सक्रिय PART के दौरान आप प्रश्न संख्या या स्क्रीन पर उपलब्ध PART टैब पर क्लिक करके प्रश्नों के बीच किसी भी क्रम में जा सकते हैं। यह सुविधा केवल वर्तमान सक्रिय PART के भीतर ही उपलब्ध होगी।
                  </div>
                </li>
                <li>
                  <div>
                    The Questions Palette displayed on the right side of screen will show the status of each question using one of the following symbols:
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    स्क्रीन के दाईं ओर प्रदर्शित प्रश्न पैलेट (Questions Palette) निम्नलिखित प्रतीकों में से किसी एक का उपयोग करके प्रत्येक प्रश्न की स्थिति दिखाएगा:
                  </div>
                  <ul className="list-none pl-1 mt-3 space-y-2.5">
                    <li className="flex items-center gap-3">
                      <div className="w-8 h-8 shrink-0 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-[#1e2330] text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold">1</div>
                      <span>You have not visited the question yet.</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div className="w-8 h-8 shrink-0 rounded bg-[#d9534f] text-white flex items-center justify-center font-bold" style={{ clipPath: "polygon(0 0, 100% 0, 100% 75%, 50% 100%, 0 75%)" }}>2</div>
                      <span>You have not answered the question.</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div className="w-8 h-8 shrink-0 rounded bg-[#5cb85c] dark:bg-emerald-600 text-white flex items-center justify-center font-bold" style={{ clipPath: "polygon(0 0, 100% 0, 100% 75%, 50% 100%, 0 75%)" }}>3</div>
                      <span>You have answered the question.</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div className="w-8 h-8 shrink-0 rounded-full bg-[#603598] text-white flex items-center justify-center font-bold">4</div>
                      <span>You have NOT answered the question, but have marked the question for review.</span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div className="w-8 h-8 shrink-0 rounded-full bg-[#603598] text-white flex items-center justify-center font-bold relative">
                        5 <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-[#5cb85c] dark:bg-emerald-500 rounded-full border border-white dark:border-[#252b3b]"></div>
                      </div>
                      <span>The question(s) &quot;Answered and Marked for Review&quot; will be considered for evaluation.</span>
                    </li>
                  </ul>
                </li>
              </ul>
            </div>
          </div>

          {/* 5. Answering */}
          <div className="grid grid-cols-[34px_1fr] sm:grid-cols-[44px_1fr] border-b border-slate-200 dark:border-slate-700/70">
            <div className="p-3 sm:p-4 text-slate-700 dark:text-slate-300 font-medium border-r border-slate-100 dark:border-slate-700/50">
              5.
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                Answering / उत्तर देना
              </h2>

              <ul className="list-disc pl-5 space-y-3 text-slate-800 dark:text-slate-200">
                <li>
                  <div>
                    Each question has four options, out of which only one is correct. Select or change your answer at any time before saving.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    हर प्रश्न के चार विकल्प होते हैं, जिनमें से केवल एक ही सही होता है। सहेजने से पहले किसी भी समय अपना उत्तर चुनें या बदलें।
                  </div>
                </li>
                <li>
                  <div>
                    Answers are saved only after clicking{' '}
                    <strong className="font-bold text-slate-900 dark:text-slate-100">Save &amp; Next</strong>.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    उत्तर चुनें या बदलें, लेकिन Save &amp; Next पर क्लिक करने के बाद ही उत्तर सुरक्षित होता है।
                  </div>
                </li>
                <li>
                  <div>
                    To change a saved answer, revisit and update it, then save again.
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    अगर उत्तर बदलना हो, तो प्रश्न पर फिर से जाकर नया उत्तर दें और फिर से सुरक्षित करें।
                  </div>
                </li>
                <li>
                  <div>Answers should be written in the booklet provided.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    उत्तर दिए गए पुस्तिका में लिखे जाने चाहिए।
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* 6. Additional Notes */}
          <div className="grid grid-cols-[34px_1fr] sm:grid-cols-[44px_1fr]">
            <div className="p-3 sm:p-4 text-slate-700 dark:text-slate-300 font-medium border-r border-slate-100 dark:border-slate-700/50">
              6.
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <h2 className="font-bold text-slate-900 dark:text-slate-100">
                Additional Notes / अतिरिक्त निर्देश
              </h2>

              <ul className="list-disc pl-5 space-y-3 text-slate-800 dark:text-slate-200">
                <li>
                  <div>Maintain silence in the exam hall and do not engage in any communication with other candidates.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    परीक्षा कक्ष में शांति बनाए रखें और अन्य उम्मीदवारों से बात न करें।
                  </div>
                </li>
                <li>
                  <div>The system saves responses for each question and auto-submits when time ends.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    हर उत्तर स्वचालित रूप से सिस्टम में सुरक्षित होता है और समय समाप्त होने पर स्वचालित रूप से जमा हो जाता है।
                  </div>
                </li>
                <li>
                  <div>If you have any queries regarding exam content, raise your hand and seek invigilator assistance without disturbing others.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    परीक्षा सामग्री से संबंधित कोई प्रश्न हो, तो हाथ उठाकर निरीक्षक से सहायता लें, दूसरों को परेशान न करें।
                  </div>
                </li>
                <li>
                  <div>In case of a technical issue (system hang, network loss, or power failure), immediately inform the invigilator without attempting to resolve it on your own.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    तकनीकी समस्या (सिस्टम हैंग, नेटवर्क फेल या बिजली चली जाना) होने पर निरीक्षक को तुरंत सूचित करें; स्वयं हल करने का प्रयास न करें।
                  </div>
                </li>
                <li>
                  <div>Bathroom breaks or leaving your seat are not allowed during the exam.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    परीक्षा के दौरान बाथरूम ब्रेक या सीट छोड़ने की अनुमति नहीं है।
                  </div>
                </li>
                <li>
                  <div>All exam materials (Rough sheets, pens) provided must be returned to the invigilator before exiting the exam hall.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    सभी परीक्षा सामग्री (रफ शीट, पेन) परीक्षा समाप्त होने पर निरीक्षक को लौटानी होगी।
                  </div>
                </li>
                <li>
                  <div>Do not attempt to capture screenshots or take photos of the exam screen at any time.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    किसी भी समय परीक्षा स्क्रीन की तस्वीर या स्क्रीनशॉट लेने का प्रयास न करें।
                  </div>
                </li>
                <li>
                  <div>Use only the designated computer and do not switch systems during the exam.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    केवल निर्दिष्ट कंप्यूटर का उपयोग करें और परीक्षा के दौरान सिस्टम न बदलें।
                  </div>
                </li>
                <li>
                  <div>Any attempt to use unfair means or malpractice will result in disqualification.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    अगर कोई अनुचित साधनों या नकल का प्रयास किया गया, तो आपकी परीक्षा रद्द कर दी जाएगी।
                  </div>
                </li>
                <li>
                  <div>Remain seated until the invigilator announces the end of the exam and confirms completion of all formalities.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    परीक्षा पूरी होने तक अपनी सीट पर बैठे रहें और निरीक्षक द्वारा औपचारिकताओं की पुष्टि होने के बाद ही उठें।
                  </div>
                </li>
                <li>
                  <div>Do not discuss or share any questions or answers with other candidates in the examination hall.</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">
                    परीक्षा कक्ष में किसी अन्य उम्मीदवार से प्रश्न या उत्तर पर चर्चा न करें और न ही साझा करें।
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="py-4 text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-[#1e2330] p-4 rounded-xl mt-4 border border-slate-200 dark:border-slate-700">
          <strong>Disclaimer:</strong> ExamSimula is an independent educational tool designed to help students practice in a simulated Computer-Based Test (CBT) environment. ExamSimula is not affiliated with, endorsed by, or associated with the National Testing Agency (NTA), the Ministry of Education, or any official examination board. The user interface is simulated solely for familiarization and educational purposes. All exam names and related trademarks are the property of their respective owners.
        </div>
      </main>

      {/* Bottom Footer with Start Exam Button */}
      <footer className="bg-white dark:bg-[#222736] border-t border-slate-200 dark:border-slate-700/70 py-3 px-4 flex justify-center sticky bottom-0 z-10">
        <button
          onClick={onStartExam}
          className="px-6 py-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white hover:bg-slate-100 dark:bg-[#1e2330] dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
        >
          Start Exam
        </button>
      </footer>
    </div>
  );
}
