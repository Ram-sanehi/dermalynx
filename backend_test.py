#!/usr/bin/env python3
"""
Dermalynx AI Backend API Test Suite
Tests all backend endpoints for functionality and error handling
"""

import requests
import json
import uuid
import time
import os
from datetime import datetime

# Get backend URL from frontend .env
BACKEND_URL = "https://skin-vision-lab.preview.emergentagent.com/api"

# Test data
TEST_USER_ID = "2e1ae29e-ac2b-4233-a25a-89b63192b046"

# Create a proper skin-colored test image (100x100 pixels)
def create_skin_test_image():
    """Create a 100x100 skin-colored test image"""
    from PIL import Image
    import numpy as np
    import io
    import base64
    
    # Create skin-colored image
    img_array = np.full((100, 100, 3), [210, 180, 140], dtype=np.uint8)
    img = Image.fromarray(img_array)
    
    # Convert to base64
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    img_base64 = base64.b64encode(buffer.read()).decode()
    return f"data:image/png;base64,{img_base64}"

TEST_IMAGE_BASE64 = create_skin_test_image()

class DermalynxTester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.test_user_id = TEST_USER_ID
        self.test_results = {}
        self.scan_id = None
        self.conversation_id = None
        
    def log_test(self, test_name: str, success: bool, details: str):
        """Log test result"""
        print(f"\n{'='*60}")
        print(f"TEST: {test_name}")
        print(f"STATUS: {'✅ PASS' if success else '❌ FAIL'}")
        print(f"DETAILS: {details}")
        print('='*60)
        
        self.test_results[test_name] = {
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
    
    def test_api_root(self):
        """Test root API endpoint"""
        try:
            response = requests.get(f"{self.base_url}/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if "Dermalynx AI API" in data.get("message", ""):
                    self.log_test("API Root", True, f"Root endpoint accessible: {data}")
                    return True
                else:
                    self.log_test("API Root", False, f"Unexpected response format: {data}")
                    return False
            else:
                self.log_test("API Root", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("API Root", False, f"Connection error: {str(e)}")
            return False
    
    def test_create_user(self):
        """Test user creation endpoint"""
        try:
            user_data = {
                "email": "test.patient@dermalynx.com",
                "name": "Sarah Johnson"
            }
            
            response = requests.post(
                f"{self.base_url}/users",
                json=user_data,
                timeout=10,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["id", "email", "name", "created_at"]
                if all(field in data for field in required_fields):
                    self.log_test("User Creation", True, f"User created successfully: {data['id']}")
                    return True, data["id"]
                else:
                    self.log_test("User Creation", False, f"Missing fields in response: {data}")
                    return False, None
            else:
                self.log_test("User Creation", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
        except Exception as e:
            self.log_test("User Creation", False, f"Error: {str(e)}")
            return False, None
    
    def test_get_user(self, user_id: str):
        """Test user retrieval endpoint"""
        try:
            response = requests.get(f"{self.base_url}/users/{user_id}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("id") == user_id:
                    self.log_test("User Retrieval", True, f"User retrieved successfully: {data['name']}")
                    return True
                else:
                    self.log_test("User Retrieval", False, f"User ID mismatch: {data}")
                    return False
            elif response.status_code == 404:
                self.log_test("User Retrieval", False, f"User not found: {user_id}")
                return False
            else:
                self.log_test("User Retrieval", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("User Retrieval", False, f"Error: {str(e)}")
            return False
    
    def test_skin_detection(self):
        """Test skin disease detection endpoint"""
        try:
            scan_data = {
                "user_id": self.test_user_id,
                "image_base64": f"data:image/png;base64,{TEST_IMAGE_BASE64}"
            }
            
            response = requests.post(
                f"{self.base_url}/scans",
                json=scan_data,
                timeout=30,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    scan = data.get("scan", {})
                    report = data.get("report", {})
                    
                    # Check scan data structure
                    scan_fields = ["id", "disease_detected", "confidence_score", "risk_level", "heatmap_base64"]
                    if all(field in scan for field in scan_fields):
                        self.scan_id = scan["id"]
                        
                        # Check report data structure
                        report_fields = ["id", "disease_name", "summary", "symptoms", "causes"]
                        if all(field in report for field in report_fields):
                            self.log_test("Skin Disease Detection", True, 
                                        f"Detection successful - Disease: {scan['disease_detected']}, "
                                        f"Confidence: {scan['confidence_score']:.2f}, "
                                        f"Risk: {scan['risk_level']}")
                            return True
                        else:
                            self.log_test("Skin Disease Detection", False, 
                                        f"Report missing required fields: {report}")
                            return False
                    else:
                        self.log_test("Skin Disease Detection", False, 
                                    f"Scan missing required fields: {scan}")
                        return False
                else:
                    error_msg = data.get("error", "Unknown error")
                    validation = data.get("validation", {})
                    self.log_test("Skin Disease Detection", False, 
                                f"Detection failed: {error_msg}, Validation: {validation}")
                    return False
            else:
                self.log_test("Skin Disease Detection", False, 
                            f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Skin Disease Detection", False, f"Error: {str(e)}")
            return False
    
    def test_llm_report_generation(self):
        """Test LLM integration for medical report generation"""
        if not self.scan_id:
            self.log_test("LLM Report Generation", False, "No scan ID available from previous test")
            return False
        
        try:
            response = requests.get(f"{self.base_url}/reports/{self.scan_id}", timeout=30)
            
            if response.status_code == 200:
                report = response.json()
                
                # Check if LLM-generated content is present and detailed
                required_fields = ["summary", "symptoms", "causes", "precautions", 
                                 "lifestyle_recommendations", "when_to_consult"]
                
                if all(field in report for field in required_fields):
                    # Check content quality (not just fallback templates)
                    summary = report.get("summary", "")
                    symptoms = report.get("symptoms", [])
                    
                    if len(summary) > 50 and len(symptoms) >= 3:
                        self.log_test("LLM Report Generation", True, 
                                    f"LLM report generated successfully - "
                                    f"Summary length: {len(summary)}, "
                                    f"Symptoms: {len(symptoms)}")
                        return True
                    else:
                        self.log_test("LLM Report Generation", False, 
                                    f"Report content appears to be fallback template - "
                                    f"Summary: '{summary[:100]}...'")
                        return False
                else:
                    self.log_test("LLM Report Generation", False, 
                                f"Report missing required fields: {list(report.keys())}")
                    return False
            elif response.status_code == 404:
                self.log_test("LLM Report Generation", False, "Report not found")
                return False
            else:
                self.log_test("LLM Report Generation", False, 
                            f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("LLM Report Generation", False, f"Error: {str(e)}")
            return False
    
    def test_pdf_download(self):
        """Test PDF report download endpoint"""
        if not self.scan_id:
            self.log_test("PDF Download", False, "No scan ID available from previous test")
            return False
        
        try:
            response = requests.get(f"{self.base_url}/reports/{self.scan_id}/pdf", timeout=30)
            
            if response.status_code == 200:
                content_type = response.headers.get("content-type", "")
                content_length = len(response.content)
                
                if "application/pdf" in content_type and content_length > 1000:
                    self.log_test("PDF Download", True, 
                                f"PDF generated successfully - Size: {content_length} bytes")
                    return True
                else:
                    self.log_test("PDF Download", False, 
                                f"Invalid PDF response - Type: {content_type}, "
                                f"Size: {content_length}")
                    return False
            elif response.status_code == 404:
                self.log_test("PDF Download", False, "Report not found for PDF generation")
                return False
            else:
                self.log_test("PDF Download", False, 
                            f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("PDF Download", False, f"Error: {str(e)}")
            return False
    
    def test_voice_ai_chat(self):
        """Test voice AI chat endpoint"""
        try:
            chat_data = {
                "user_id": self.test_user_id,
                "message": "I have a red rash on my arm that's been itching for a few days. What could it be?"
            }
            
            response = requests.post(
                f"{self.base_url}/chat",
                json=chat_data,
                timeout=60,  # Longer timeout for LLM response
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("success"):
                    ai_response = data.get("response", "")
                    conversation_id = data.get("conversation_id", "")
                    
                    if len(ai_response) > 20 and conversation_id:
                        self.conversation_id = conversation_id
                        self.log_test("Voice AI Chat", True, 
                                    f"AI responded successfully - "
                                    f"Response length: {len(ai_response)}, "
                                    f"Conv ID: {conversation_id[:8]}...")
                        return True
                    else:
                        self.log_test("Voice AI Chat", False, 
                                    f"Empty or invalid AI response: '{ai_response}'")
                        return False
                else:
                    self.log_test("Voice AI Chat", False, f"Chat API returned success=false: {data}")
                    return False
            else:
                self.log_test("Voice AI Chat", False, 
                            f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Voice AI Chat", False, f"Error: {str(e)}")
            return False
    
    def test_conversation_history(self):
        """Test conversation retrieval"""
        if not self.conversation_id:
            self.log_test("Conversation History", False, "No conversation ID from previous test")
            return False
        
        try:
            response = requests.get(
                f"{self.base_url}/conversations/{self.conversation_id}", 
                timeout=10
            )
            
            if response.status_code == 200:
                conversation = response.json()
                messages = conversation.get("messages", [])
                
                if len(messages) >= 2:  # User message + AI response
                    self.log_test("Conversation History", True, 
                                f"Conversation retrieved - Messages: {len(messages)}")
                    return True
                else:
                    self.log_test("Conversation History", False, 
                                f"Insufficient messages in conversation: {messages}")
                    return False
            else:
                self.log_test("Conversation History", False, 
                            f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Conversation History", False, f"Error: {str(e)}")
            return False
    
    def test_scan_history(self):
        """Test scan history retrieval"""
        try:
            response = requests.get(
                f"{self.base_url}/scans/user/{self.test_user_id}", 
                timeout=10
            )
            
            if response.status_code == 200:
                scans = response.json()
                if isinstance(scans, list):
                    self.log_test("Scan History", True, 
                                f"Scan history retrieved - Count: {len(scans)}")
                    return True
                else:
                    self.log_test("Scan History", False, f"Invalid response format: {scans}")
                    return False
            else:
                self.log_test("Scan History", False, 
                            f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Scan History", False, f"Error: {str(e)}")
            return False
    
    def run_comprehensive_test(self):
        """Run all backend tests"""
        print(f"\n🚀 Starting Dermalynx AI Backend Testing")
        print(f"Backend URL: {self.base_url}")
        print(f"Test User ID: {self.test_user_id}")
        print(f"Test Time: {datetime.now()}")
        
        # Test sequence for focused tasks
        tests = [
            ("API Connectivity", self.test_api_root),
            ("User Creation", lambda: self.test_create_user()[0]),
            ("User Retrieval", lambda: self.test_get_user(self.test_user_id)),
            ("Skin Disease Detection", self.test_skin_detection),
            ("LLM Report Generation", self.test_llm_report_generation),
            ("PDF Report Download", self.test_pdf_download),
            ("Voice AI Chat", self.test_voice_ai_chat),
            ("Conversation History", self.test_conversation_history),
            ("Scan History", self.test_scan_history)
        ]
        
        results = {}
        for test_name, test_func in tests:
            try:
                result = test_func()
                results[test_name] = result
                if not result:
                    print(f"\n⚠️  Critical test failed: {test_name}")
            except Exception as e:
                print(f"\n💥 Test crashed: {test_name} - {str(e)}")
                results[test_name] = False
                self.log_test(test_name, False, f"Test crashed: {str(e)}")
        
        # Summary
        passed = sum(1 for r in results.values() if r)
        total = len(results)
        
        print(f"\n{'='*60}")
        print(f"🔍 BACKEND TESTING SUMMARY")
        print(f"{'='*60}")
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {passed/total*100:.1f}%")
        
        # Critical failures
        critical_failures = []
        for test_name, success in results.items():
            if not success and test_name in ["Skin Disease Detection", "LLM Report Generation", "Voice AI Chat"]:
                critical_failures.append(test_name)
        
        if critical_failures:
            print(f"\n❌ CRITICAL FAILURES:")
            for failure in critical_failures:
                print(f"  - {failure}")
        
        return results

if __name__ == "__main__":
    tester = DermalynxTester()
    results = tester.run_comprehensive_test()