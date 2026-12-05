package com.example.productmanagement;

import com.example.productmanagement.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:products;MODE=MySQL;DB_CLOSE_DELAY=-1", "spring.datasource.username=sa", "spring.datasource.password=", "spring.jpa.hibernate.ddl-auto=create-drop", "app.open-browser=false"})
@AutoConfigureMockMvc
class ProductApiTest {
 @Autowired MockMvc mvc;
 @Autowired ObjectMapper json;
 @Autowired ProductRepository repository;
 private static final String API="/api/v1/products";
 @BeforeEach void reset(){repository.deleteAll();}
 private String body(String name,String category,String price,String quantity){return "{\"productName\":\""+name+"\",\"category\":\""+category+"\",\"price\":"+price+",\"quantity\":"+quantity+"}";}
 private int add(String name,String category,String price,String quantity) throws Exception {
  String response=mvc.perform(post(API).contentType("application/json").content(body(name,category,price,quantity))).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
  return json.readTree(response).get("productId").asInt();
 }
 @Test void crudAndReports() throws Exception {
  int a=add("Notebook","Stationery","60","100"), b=add("Chair","Furniture","2500","0");
  assertNotEquals(a,b);
  mvc.perform(get(API)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));
  mvc.perform(get(API+"/"+b)).andExpect(jsonPath("$.lowStock").value(true));
  mvc.perform(get(API+"/reports/price").param("minPrice","500")).andExpect(jsonPath("$[0].productId").value(b));
  mvc.perform(get(API+"/reports/category").param("category","stationery")).andExpect(jsonPath("$[0].productId").value(a));
  mvc.perform(get(API+"/reports/top-stock").param("limit","1")).andExpect(jsonPath("$[0].productId").value(a));
  mvc.perform(get(API+"/reports/low-stock")).andExpect(jsonPath("$[0].productId").value(b));
  mvc.perform(put(API+"/"+b).contentType("application/json").content(body("Desk Chair","Furniture","2700","12"))).andExpect(status().isOk()).andExpect(jsonPath("$.quantity").value(12));
  assertEquals("Desk Chair",repository.findById(b).orElseThrow().getProductName());
  mvc.perform(delete(API+"/"+b)).andExpect(status().isNoContent());
  mvc.perform(get(API+"/"+b)).andExpect(status().isNotFound());
 }
 @Test void invalidInput() throws Exception {
  for(String invalid:new String[]{body("Bad@Name","Others","10","1"),body(" ","Others","10","1"),body("Pen","Others","0","1"),body("Pen","Others","-1","1"),body("Pen","Others","10","-1"),body("Pen","Others","10","1.5"),body("Pen","Invalid","10","1"),body("Pen","Others","1.234","1")})
   mvc.perform(post(API).contentType("application/json").content(invalid)).andExpect(status().isBadRequest());
  mvc.perform(get(API+"/reports/price").param("minPrice","-1")).andExpect(status().isBadRequest());
  mvc.perform(get(API+"/reports/top-stock").param("limit","0")).andExpect(status().isBadRequest());
  assertEquals(0,repository.count());
 }
}
