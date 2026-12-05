import React, { useState } from 'react';
import ThemeToggle from './ThemeToggle';

interface RrbNtpcInstructionsViewProps {
  examTitle?: string;
  durationMins: number;
  totalQuestions: number;
  totalMarks?: number;
  positiveMarking?: string | number;
  negativeMarking?: string | number;
  onStartExam: () => void;
}

function formatNegativeOrdinal(val: string | number): string {
  const str = String(val ?? '1/3').trim();
  if (str === '1/3' || Math.abs(Number(str) - 1 / 3) < 0.005) {
    return '1/3rd';
  }
  return str;
}

function formatNegativeFractionText(val: string | number): string {
  const str = String(val ?? '1/3').trim();
  if (str === '1/3' || Math.abs(Number(str) - 1 / 3) < 0.005) {
    return '1/3';
  }
  return str;
}

export default function RrbNtpcInstructionsView({
  examTitle,
  durationMins,
  totalQuestions,
  totalMarks,
  positiveMarking = '1',
  negativeMarking = '1/3',
  onStartExam,
}: RrbNtpcInstructionsViewProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [viewLanguage, setViewLanguage] = useState<'English' | 'Hindi'>('English');
  const [isDeclared, setIsDeclared] = useState(false);

  const safeDurationMins = durationMins > 0 ? durationMins : 90;
  const safeTotalQuestions = totalQuestions > 0 ? totalQuestions : 100;
  const safeTotalMarks = totalMarks && totalMarks > 0 ? totalMarks : safeTotalQuestions;
  const pwbdDurationMins = Math.round((safeDurationMins * 4) / 3);
  const posMarkStr = String(positiveMarking ?? '1').trim() || '1';
  const negOrdinal = formatNegativeOrdinal(negativeMarking);
  const negFraction = formatNegativeFractionText(negativeMarking);

  const goToStep = (nextStep: 1 | 2) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-white dark:bg-[#1a1e29] min-h-screen flex flex-col text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Language & Theme Utility Bar */}
      <div className="border-b border-slate-200 dark:border-slate-700/60 bg-slate-50/80 dark:bg-[#222736] px-4 sm:px-8 py-2.5 flex items-center justify-between sticky top-0 z-20">
        <div className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 truncate">
          {examTitle || 'RRB NTPC Graduate Level I'}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-medium">
            <span>View in :</span>
            <select
              value={viewLanguage}
              onChange={(e) => setViewLanguage(e.target.value as 'English' | 'Hindi')}
              className="bg-white dark:bg-[#1a1e29] border border-slate-300 dark:border-slate-600 rounded px-2 py-1 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
            </select>
          </label>
          <ThemeToggle size="sm" />
        </div>
      </div>

      {/* Main Instructions Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 font-serif text-sm sm:text-[15px] leading-relaxed">
        {step === 1 ? (
          <div className="space-y-6">
            <h1 className="text-xl sm:text-2xl font-bold text-center text-slate-900 dark:text-slate-100">
              {viewLanguage === 'Hindi'
                ? 'कृपया निर्देशों को ध्यानपूर्वक पढ़ें'
                : 'Please read the instructions carefully'}
            </h1>

            {/* Section A: General Instructions */}
            <section className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {viewLanguage === 'Hindi' ? 'A. सामान्य निर्देश:' : 'A. General Instructions:'}
              </h2>

              {viewLanguage === 'Hindi' ? (
                <ol className="list-decimal pl-6 space-y-2 text-slate-800 dark:text-slate-200">
                  <li>परीक्षा की कुल अवधि: {safeDurationMins} मिनट</li>
                  <li>प्रश्नों की संख्या: {safeTotalQuestions}</li>
                  <li>
                    सभी प्रश्न <strong>वस्तुनिष्ठ प्रकार (objective type)</strong> के हैं। प्रत्येक प्रश्न के चार विकल्प दिए गए हैं जिनमें से केवल एक ही सही उत्तर होगा।
                  </li>
                  <li>
                    गलत उत्तरों के लिए <strong>ऋणात्मक अंकन (negative marking)</strong> होगा। प्रत्येक गलत उत्तर के लिए {negFraction} अंक काटा जाएगा।
                  </li>
                  <li>
                    <strong className="underline">
                      अपना उत्तर सुरक्षित करने के लिए प्रत्येक प्रश्न का उत्तर देने के बाद Save and Next बटन पर क्लिक करें।
                    </strong>{' '}
                    अन्यथा आपका उत्तर सहेजा नहीं जाएगा।
                  </li>
                  <li>
                    <strong>भाषा:</strong> आप प्रश्न पत्र को आवेदन भरते समय चुनी गई भाषा और अंग्रेजी भाषा में देख सकते हैं। यदि अंग्रेजी भाषा चुनी गई है, तो प्रश्न पत्र केवल अंग्रेजी भाषा में ही देखा जा सकता है। निर्देश और प्रश्न आपके द्वारा निर्देश पृष्ठ तथा प्रश्न पत्र के ऊपरी दाएँ कोने में स्थित भाषा ड्रॉप-डाउन सूची से चुनी गई भाषा में प्रदर्शित होंगे। आप प्रश्न स्क्रीन के ऊपरी दाएँ कोने में उपलब्ध &quot;View in&quot; ड्रॉप-डाउन सूची से आवश्यक विकल्प चुनकर परीक्षा के दौरान अंग्रेजी या चुनी गई भाषा का प्रश्न पत्र देख सकते हैं।
                  </li>
                  <li>एक समय में स्क्रीन पर एक ही प्रश्न प्रदर्शित होगा।</li>
                  <li>
                    परीक्षा पूरी करने के लिए उपलब्ध समय स्क्रीन के ऊपरी दाएँ कोने में काउंटडाउन टाइमर के माध्यम से प्रदर्शित होगा। यह शेष समय को <strong>Time Left</strong> के रूप में दिखाएगा। परीक्षा शुरू होने पर टाइमर {safeDurationMins} मिनट दिखाएगा जो समय बीतने के साथ धीरे-धीरे कम होगा। जब टाइमर शून्य पर पहुँच जाएगा, तो परीक्षा स्वतः समाप्त हो जाएगी और सिस्टम द्वारा स्वचालित रूप से जमा कर दी जाएगी।
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal pl-6 space-y-2 text-slate-800 dark:text-slate-200">
                  <li>Total duration of examination: {safeDurationMins}</li>
                  <li>Number of questions: {safeTotalQuestions}</li>
                  <li>
                    All questions are of <strong>objective type</strong>. Four options are given to each question out of which only one will be the correct answer.
                  </li>
                  <li>
                    There will be <strong>negative marking</strong> for wrong answers. {negOrdinal} mark will be deducted for every wrong answer.
                  </li>
                  <li>
                    <strong className="underline">
                      Click on Save and Next button after answering every question to save your answer.
                    </strong>{' '}
                    Otherwise, your answer will not be saved.
                  </li>
                  <li>
                    <strong>Language:</strong> You can view the Question paper in the language opted for at the time of filling the Application and in English Language. If English Language is opted, then question paper can be viewed in English Language only. The instructions and the questions shall be displayed in the language chosen by you from the drop-down language list in the instructions page as well as on the top right corner of Question paper. The questions will appear on the screen in the selected language. You can refer the English or opted language version of the Question Paper during the exam by selecting the required option from the drop-down list available as &quot;View in&quot; on the top right corner of the question screen.
                  </li>
                  <li>One question will be displayed on the screen at a time.</li>
                  <li>
                    Time available for you to complete the examination will be displayed through a countdown timer in the top right-hand corner of the screen. It will display the remaining time as <strong>Time Left</strong>. At the beginning of exam, timer will show {safeDurationMins} minutes which will reduce gradually with passage of time. When the timer reaches zero, the examination will end by itself, and your examination will be submitted by the system automatically.
                  </li>
                </ol>
              )}
            </section>

            {/* Section B: Question Number Box */}
            <section className="space-y-3 pt-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {viewLanguage === 'Hindi' ? 'B. प्रश्न संख्या बॉक्स (Question Number Box):' : 'B. Question Number Box:'}
              </h2>

              <ol className="list-decimal pl-6 space-y-2.5 text-slate-800 dark:text-slate-200">
                <li>
                  <span>
                    {viewLanguage === 'Hindi'
                      ? 'स्क्रीन के दाईं ओर प्रदर्शित प्रश्न संख्या बॉक्स निम्नलिखित प्रतीकों में से किसी एक का उपयोग करके प्रत्येक प्रश्न की स्थिति दिखाएगा:'
                      : 'Question Number Box displayed on the right side of the screen will show the status of each question using one of the following symbols:'}
                  </span>

                  <ul className="list-none pl-4 mt-3 space-y-2.5 font-sans text-xs sm:text-sm">
                    <li className="flex items-center gap-3">
                      <div className="w-7 h-7 shrink-0 rounded border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-[#1e2330] text-slate-700 dark:text-slate-200 flex items-center justify-center font-bold shadow-2xs">
                        1
                      </div>
                      <span>
                        {viewLanguage === 'Hindi'
                          ? 'आपने अभी तक प्रश्न को देखा नहीं है।'
                          : 'You have not visited the question yet.'}
                      </span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div
                        className="w-7 h-7 shrink-0 bg-[#d9534f] text-white flex items-center justify-center font-bold shadow-2xs"
                        style={{ clipPath: 'polygon(0 0, 100% 0, 100% 75%, 50% 100%, 0 75%)' }}
                      >
                        2
                      </div>
                      <span>
                        {viewLanguage === 'Hindi'
                          ? 'आपने प्रश्न का उत्तर नहीं दिया है।'
                          : 'You have not answered the question.'}
                      </span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div
                        className="w-7 h-7 shrink-0 bg-[#5cb85c] dark:bg-emerald-600 text-white flex items-center justify-center font-bold shadow-2xs"
                        style={{ clipPath: 'polygon(0 25%, 50% 0, 100% 25%, 100% 100%, 0 100%)' }}
                      >
                        3
                      </div>
                      <span>
                        {viewLanguage === 'Hindi'
                          ? 'आपने प्रश्न का उत्तर दे दिया है।'
                          : 'You have answered the question.'}
                      </span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div className="w-7 h-7 shrink-0 rounded-full bg-[#603598] text-white flex items-center justify-center font-bold shadow-2xs">
                        4
                      </div>
                      <span>
                        {viewLanguage === 'Hindi'
                          ? 'आपने प्रश्न का उत्तर नहीं दिया है, लेकिन समीक्षा के लिए चिह्नित किया है।'
                          : 'You have NOT answered the question, but have marked the question for review.'}
                      </span>
                    </li>
                    <li className="flex items-center gap-3">
                      <div className="w-7 h-7 shrink-0 rounded-full bg-[#603598] text-white flex items-center justify-center font-bold relative shadow-2xs">
                        5
                        <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#5cb85c] dark:bg-emerald-500 rounded-full border border-white dark:border-[#1a1e29]" />
                      </div>
                      <span>
                        {viewLanguage === 'Hindi'
                          ? 'आपने प्रश्न का उत्तर दिया है और समीक्षा के लिए चिह्नित किया है। इसका मूल्यांकन किया जाएगा।'
                          : 'You have answered the question and marked for review. This will be considered for evaluation.'}
                      </span>
                    </li>
                  </ul>

                  <p className="mt-3 text-slate-800 dark:text-slate-200">
                    {viewLanguage === 'Hindi'
                      ? 'किसी प्रश्न के लिए ‘Marked for Review’ स्थिति केवल यह दर्शाती है कि आप उस प्रश्न को दोबारा देखना चाहते हैं।'
                      : 'The ‘Marked for Review’ status for a question simply indicates that you would like to look at that question again.'}
                  </p>
                </li>

                <li>
                  {viewLanguage === 'Hindi'
                    ? 'प्रश्न संख्या बॉक्स को छोटा करने के लिए आप प्रश्न संख्या बॉक्स के बाईं ओर दिखाई देने वाले ">" तीर पर क्लिक कर सकते हैं। इससे आप प्रश्न को स्क्रीन के बड़े हिस्से पर देख सकेंगे। प्रश्न संख्या बॉक्स को फिर से देखने के लिए आप स्क्रीन के दाईं ओर दिखाई देने वाले "<" तीर पर क्लिक कर सकते हैं।'
                    : 'You can click on the ">" arrow which appears to the left of question number box to minimise the question number box. This will enable you to view the question on a bigger area of the screen. To view the question number box again, you can click on "<" arrow which appears on the right side of the screen.'}
                </li>

                <li>
                  {viewLanguage === 'Hindi' ? (
                    <>
                      बिना स्क्रॉल किए प्रश्न क्षेत्र के नीचे जाने के लिए{' '}
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-[#2c75b3] text-white rounded-full text-xs font-bold align-middle mx-0.5 font-sans">
                        ↓
                      </span>{' '}
                      पर और ऊपर जाने के लिए{' '}
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-[#2c75b3] text-white rounded-full text-xs font-bold align-middle mx-0.5 font-sans">
                        ↑
                      </span>{' '}
                      पर क्लिक कर सकते हैं।
                    </>
                  ) : (
                    <>
                      You can click on{' '}
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-[#2c75b3] text-white rounded-full text-xs font-bold align-middle mx-0.5 font-sans">
                        ↓
                      </span>{' '}
                      to navigate to the bottom and{' '}
                      <span className="inline-flex items-center justify-center w-6 h-6 bg-[#2c75b3] text-white rounded-full text-xs font-bold align-middle mx-0.5 font-sans">
                        ↑
                      </span>{' '}
                      to navigate to the top of the question area, without scrolling.
                    </>
                  )}
                </li>

                <li>
                  {viewLanguage === 'Hindi'
                    ? 'उत्तर दिए गए, उत्तर न दिए गए, न देखे गए, समीक्षा के लिए चिह्नित तथा उत्तर दिए गए और समीक्षा के लिए चिह्नित प्रश्नों की संख्या का सारांश प्रश्न संख्या बॉक्स के ऊपर प्रदर्शित होगा।'
                    : 'The summary of number of questions answered, not answered, not visited, marked for review and answered and marked for review will be displayed above the question number box.'}
                </li>
              </ol>
            </section>

            {/* Section C: Answering a Question */}
            <section className="space-y-2.5 pt-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {viewLanguage === 'Hindi' ? 'C. प्रश्न का उत्तर देना' : 'C. Answering a Question'}
              </h2>

              {viewLanguage === 'Hindi' ? (
                <ol className="list-decimal pl-6 space-y-2 text-slate-800 dark:text-slate-200">
                  <li>
                    प्रश्न स्क्रीन पर प्रश्न संख्या 1 से {safeTotalQuestions} तक क्रमिक क्रम में दिखाई देंगे, जिनका उत्तर नीचे दिए अनुसार एक-एक करके दिया जा सकता है:
                    <ol className="list-[lower-alpha] pl-6 mt-1.5 space-y-1">
                      <li>अपना उत्तर चुनने के लिए विकल्पों में से किसी एक के बटन पर क्लिक करें</li>
                      <li>
                        अपने चुने हुए उत्तर को हटाने के लिए चुने हुए विकल्प के बटन पर दोबारा क्लिक करें या <strong>Clear Response</strong> बटन पर क्लिक करें
                      </li>
                      <li>अपना चुना हुआ उत्तर बदलने के लिए जिस विकल्प को आप चुनना चाहते हैं उसके बटन पर क्लिक करें।</li>
                      <li className="underline">
                        अपना उत्तर सुरक्षित करने के लिए आपको <strong>Save &amp; Next</strong> बटन पर क्लिक करना <strong>अनिवार्य</strong> है।
                      </li>
                      <li>
                        किसी प्रश्न के लिए चिह्नित विकल्प पर संदेह होने की स्थिति में, <strong>Mark for Review &amp; Next</strong> बटन पर क्लिक करके प्रश्न को समीक्षा के लिए चिह्नित किया जा सकता है। यदि चिह्नित विकल्प की समीक्षा नहीं की जाती है, तो मूल रूप से चिह्नित विकल्प का मूल्यांकन किया जाएगा।
                      </li>
                    </ol>
                  </li>
                  <li>
                    पहले से उत्तर दिए गए प्रश्न का उत्तर बदलने के लिए, पहले प्रश्न संख्या बॉक्स से उस प्रश्न संख्या पर क्लिक करें और ऊपर 1 में बताई गई उत्तर देने की प्रक्रिया का पालन करें।
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal pl-6 space-y-2 text-slate-800 dark:text-slate-200">
                  <li>
                    The questions will appear on the screen in serial order from question number 1 to {safeTotalQuestions}, which can be answered one by one as given below:
                    <ol className="list-[lower-alpha] pl-6 mt-1.5 space-y-1">
                      <li>To select your answer, click on the button of one of the options</li>
                      <li>
                        To deselect your chosen answer, click on the button of the chosen option again or click on the{' '}
                        <strong>Clear Response</strong> button
                      </li>
                      <li>To change your chosen answer, click on the button of option you want to choose.</li>
                      <li className="underline">
                        To save your answer, you <strong>MUST</strong> click on the <strong>Save &amp; Next</strong> button.
                      </li>
                      <li>
                        In case of doubt on the option marked for a question, the question can be marked for review by clicking{' '}
                        <strong>Mark for Review &amp; Next</strong> button. In case the marked option is not reviewed, the originally marked option shall be considered for evaluation.
                      </li>
                    </ol>
                  </li>
                  <li>
                    To change your answer to a question that has already been answered, first click on that question number from the question number box and follow the procedure for answering as mentioned at 1 above.
                  </li>
                </ol>
              )}
            </section>

            {/* Section D: Instruction for enlarging images */}
            <section className="space-y-2 pt-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {viewLanguage === 'Hindi'
                  ? 'D. छवियों को बड़ा करके देखने के लिए निर्देश'
                  : 'D. Instruction for enlarging images'}
              </h2>
              <p className="text-slate-800 dark:text-slate-200">
                {viewLanguage === 'Hindi'
                  ? 'प्रश्न में दी गई छवि को बड़े आकार में देखने के लिए, छवि पर क्लिक करें और माउस के स्क्रॉलिंग व्हील को घुमाएँ।'
                  : 'To view the image provided in the question in a bigger size, click on the image and rotate the scrolling wheel on the mouse.'}
              </p>
            </section>
          </div>
        ) : (
          /* Step 2: Other Important Instructions */
          <div className="space-y-5 font-sans">
            <h1 className="text-lg sm:text-xl font-bold text-center underline text-slate-900 dark:text-slate-100">
              {viewLanguage === 'Hindi' ? 'अन्य महत्वपूर्ण निर्देश' : 'Other Important Instructions'}
            </h1>

            <ol className="list-decimal pl-6 space-y-3 text-slate-800 dark:text-slate-200 text-sm sm:text-[15px] leading-relaxed">
              <li>
                <p>
                  {viewLanguage === 'Hindi'
                    ? 'प्रश्न पत्र में वस्तुनिष्ठ प्रकार के प्रश्न निम्नानुसार होंगे:'
                    : 'The Question Paper consists of objective type questions as follows:'}
                </p>
                <div className="overflow-x-auto my-3">
                  <table className="w-full max-w-3xl border-collapse border border-slate-800 dark:border-slate-600 text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-[#222736] text-slate-900 dark:text-slate-100 font-bold">
                        <th className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-center w-20">
                          SR.NO.
                        </th>
                        <th className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-left">
                          Subjects
                        </th>
                        <th className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-center w-40">
                          No. of Questions
                        </th>
                        <th className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-center w-44">
                          Marks for the Section
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-center">1</td>
                        <td className="border border-slate-800 dark:border-slate-600 px-3 py-2 font-medium">
                          RRB NTPC Graduate Level I
                        </td>
                        <td className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-center">
                          {safeTotalQuestions}
                        </td>
                        <td className="border border-slate-800 dark:border-slate-600 px-3 py-2 text-center">
                          {safeTotalMarks}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </li>

              <li>
                You will be given <strong>{safeDurationMins} minutes</strong> to attempt{' '}
                <strong>{safeTotalQuestions}</strong> questions. ({pwbdDurationMins} Minutes for eligible{' '}
                <strong>PwBD</strong> candidates accompanied with Scribe)
              </li>

              <li>
                Questions will be available in <strong>15</strong> languages.
              </li>

              <li>
                Each question will have <strong>4</strong> alternatives, out of which only one will be the correct answer.
              </li>

              <li>
                Candidates shall be awarded {posMarkStr} mark{posMarkStr === '1' ? '' : 's'} for each correct answer. No mark shall be awarded or deducted for questions not attempted.
              </li>

              <li>
                <strong>
                  There will be a negative marking of {negFraction} mark per wrong answer attempted.
                </strong>
              </li>

              <li>
                One question will be displayed on the screen at a time. You are requested to be aware of the amount of time you spend per question as you have to answer {safeTotalQuestions} questions in {safeDurationMins} minutes.
              </li>

              <li>
                Copy the declaration displayed on your screen in your running Handwriting, (Not in Block Letters), only in the presence of invigilator on examination day. The candidature of the candidate shall be liable to be rejected if the candidate either writes this Mandatory Handwriting sample in Capital Letter or Leaves this space blank.
              </li>

              <li>
                Ensure that your passport size photograph is pasted on the RRB-foil of the e-call letter.
              </li>

              <li>
                During examination, your photograph and biometric will be captured.
              </li>

              <li>
                Bio break / movement out of the lab is not permitted after the biometric LTI capture and photo capture.
              </li>

              <li>
                Candidates availing assistance of scribe will have to communicate with the scribe only in the language opted in the online application.
              </li>

              <li>
                Indulging in any type of malpractice / unfair means / misbehaviour / indiscipline in the examination hall / impersonation will disqualify the candidate and he / she will be{' '}
                <strong>debarred from all Future RRB examinations &amp; appointment in Railways.</strong>
              </li>

              <li>
                Candidate should write his / her Name and Roll Number on the Rough sheet(s) provided for rough work. The Rough sheet(s) will have to be returned after the test.
              </li>

              <li>
                After completion of the CBT, candidate should wait for the instructions from the invigilator and leave the exam hall in an orderly manner duly maintaining social distance.
              </li>

              <li>
                Do not indulge in any group discussions or crowding outside the exam hall and leave the test center immediately taking back your belongings if any.
              </li>
            </ol>

            {/* Disclaimer */}
            <div className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 italic bg-slate-50 dark:bg-[#1e2330] rounded-xl border border-slate-200 dark:border-slate-700 mt-4">
              <strong>Disclaimer:</strong> ExamSimula is an independent educational tool designed to help students practice in a simulated Computer-Based Test (CBT) environment. ExamSimula is not affiliated with, endorsed by, or associated with the Railway Recruitment Board (RRB) or any official examination board. The user interface is simulated solely for familiarization and educational purposes.
            </div>

            {/* Candidate Declaration Checkbox */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700/70">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isDeclared}
                  onChange={(e) => setIsDeclared(e.target.checked)}
                  className="mt-1 w-4 h-4 text-blue-600 rounded border-slate-300 dark:border-slate-600 focus:ring-blue-500 dark:bg-[#1a1e29]"
                />
                <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                  I have read and understood the instructions. All computer hardware allotted to me are in proper working condition. I declare that I am not in possession of / not wearing / not carrying any prohibited gadget like mobile phone, bluetooth devices etc. / any prohibited material with me into the Examination Hall. I agree that in case of not adhering to the instructions, I shall be liable to be debarred from this Test and/or to disciplinary action, which may include ban from future Tests / Examinations.
                </span>
              </label>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Sticky Navigation Footer */}
      <footer className="bg-white dark:bg-[#222736] border-t border-slate-200 dark:border-slate-700/70 py-3 px-4 sm:px-8 sticky bottom-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          {step === 2 ? (
            <button
              onClick={() => goToStep(1)}
              className="px-5 py-2 rounded border border-slate-300 dark:border-slate-600 bg-white hover:bg-slate-100 dark:bg-[#1e2330] dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              &lt; Previous
            </button>
          ) : (
            <div />
          )}

          {step === 1 ? (
            <button
              onClick={() => goToStep(2)}
              className="px-6 py-2 rounded border border-[#2c75b3] bg-[#3886c4] hover:bg-[#2c75b3] text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              Next &gt;
            </button>
          ) : (
            <button
              disabled={!isDeclared}
              onClick={onStartExam}
              className={`px-7 py-2 rounded text-xs sm:text-sm font-semibold shadow-2xs transition-colors ${
                isDeclared
                  ? 'bg-[#3886c4] hover:bg-[#2c75b3] text-white cursor-pointer'
                  : 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
              }`}
            >
              I am ready to begin
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
